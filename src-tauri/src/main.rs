#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
//! DueTray native side: only what the webview cannot do (files, tray, Windows alerts, startup).

use std::fs::{File, OpenOptions};
use std::path::{Component, Path, PathBuf};
use std::sync::OnceLock;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;

use serde::{Deserialize, Serialize};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder, WindowEvent, Wry};
use tauri_winrt_notification::{Scenario, Toast};
use windows::core::{Interface, HSTRING};
use windows::Win32::System::Com::{CoCreateInstance, CoInitializeEx, IPersistFile, CLSCTX_INPROC_SERVER, COINIT_APARTMENTTHREADED};
use windows::Win32::UI::Shell::{IShellLinkW, ShellLink};
use windows_registry::CURRENT_USER;

const APP: &str = "DueTray";
const REPO: &str = "https://github.com/alejandrodeveloper7/DueTray";
/// Name of the app for Windows notifications, and its startup entry.
const APP_ID: &str = "alejandrodeveloper7.DueTray";
const RUN_KEY: &str = r"Software\Microsoft\Windows\CurrentVersion\Run";
/// Argument to start in the tray, without the window.
const HIDDEN: &str = "--tray";
static DATA_DIR: OnceLock<PathBuf> = OnceLock::new();
static QUITTING: AtomicBool = AtomicBool::new(false);
static INSTANCE_LOCK: OnceLock<File> = OnceLock::new();

fn err(path: &Path, e: std::io::Error) -> String { format!("{}: {}", path.display(), e) }

/// Path of a file of the data folder. Names cannot leave it.
fn in_data(name: &str) -> Result<PathBuf, String> {
    let rel = Path::new(name);
    if name.is_empty() || !rel.components().all(|c| matches!(c, Component::Normal(_))) { return Err(format!("{name}: not a data file")); }
    Ok(DATA_DIR.get().ok_or("no data folder")?.join(rel))
}

/// Write through a temp file, so a crash never leaves half a file.
fn write_safely(p: &Path, text: &str) -> Result<(), String> {
    let mut tmp = p.as_os_str().to_owned();
    tmp.push(".tmp");
    let tmp = PathBuf::from(tmp);
    let done = (|| {
        let mut f = File::create(&tmp)?;
        std::io::Write::write_all(&mut f, text.as_bytes())?;
        f.sync_all()?;
        drop(f);
        std::fs::rename(&tmp, p)
    })();
    done.map_err(|e| {
        let _ = std::fs::remove_file(&tmp);
        err(p, e)
    })
}

/// Text of a data file, or null when it does not exist. Bytes that are not UTF-8 are replaced, never an error.
#[tauri::command(async)]
fn read_data(name: String) -> Result<Option<String>, String> {
    let p = in_data(&name)?;
    match std::fs::read(&p) {
        Ok(b) => Ok(Some(String::from_utf8_lossy(&b).into_owned())),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(err(&p, e)),
    }
}

#[tauri::command(async)]
fn write_data(name: String, text: String) -> Result<(), String> {
    let p = in_data(&name)?;
    if let Some(d) = p.parent() { std::fs::create_dir_all(d).map_err(|e| err(d, e))?; }
    write_safely(&p, &text)
}

/// Names of the files in a folder of the data folder. A missing folder is empty.
#[tauri::command(async)]
fn list_data(folder: String) -> Result<Vec<String>, String> {
    Ok(std::fs::read_dir(in_data(&folder)?).map(|d| {
        d.flatten().filter(|e| e.path().is_file()).map(|e| e.file_name().to_string_lossy().into_owned()).collect()
    }).unwrap_or_default())
}

#[tauri::command(async)]
fn remove_data(name: String) -> Result<(), String> {
    let p = in_data(&name)?;
    std::fs::remove_file(&p).map_err(|e| err(&p, e))
}

/// A copy the user chose in a dialog.
#[tauri::command(async)]
fn read_copy(path: String) -> Result<String, String> {
    let p = Path::new(&path);
    std::fs::read(p).map(|b| String::from_utf8_lossy(&b).into_owned()).map_err(|e| err(p, e))
}
#[tauri::command(async)]
fn write_copy(path: String, text: String) -> Result<(), String> { write_safely(Path::new(&path), &text) }

/// Open a page of the repository of this app in the browser. Nothing else can be opened.
#[tauri::command]
fn open_url(url: String) -> Result<(), String> {
    let page = url.strip_prefix(REPO).ok_or("address not allowed")?;
    if !page.starts_with('/') || !page.bytes().all(|c| c.is_ascii_alphanumeric() || b"/-_.".contains(&c)) || page.contains("..") { return Err("address not allowed".into()); }
    open_in_browser(&url)
}

fn open_in_browser(url: &str) -> Result<(), String> {
    #[link(name = "shell32")]
    extern "system" {
        fn ShellExecuteW(hwnd: *mut std::ffi::c_void, verb: *const u16, file: *const u16, args: *const u16, dir: *const u16, show: i32) -> isize;
    }
    let wide = |s: &str| s.encode_utf16().chain([0]).collect::<Vec<u16>>();
    let (verb, file) = (wide("open"), wide(url));
    // SAFETY: both strings end in 0 and live until the call returns; the other pointers may be null.
    let r = unsafe { ShellExecuteW(std::ptr::null_mut(), verb.as_ptr(), file.as_ptr(), std::ptr::null(), std::ptr::null(), 1) };
    if r > 32 { Ok(()) } else { Err(format!("ShellExecute: {r}")) }
}

/// "DueTray_data" next to the exe when writable (portable), else %APPDATA%.
fn resolve_data_dir() -> PathBuf {
    let portable = || {
        let dir = std::env::current_exe().ok()?.parent()?.join(format!("{APP}_data"));
        std::fs::create_dir_all(&dir).ok()?;
        let probe = dir.join(".write_test");
        std::fs::write(&probe, b"ok").ok()?;
        let _ = std::fs::remove_file(probe);
        Some(dir)
    };
    portable().unwrap_or_else(|| {
        let d = std::env::var("APPDATA").map(PathBuf::from).unwrap_or_else(|_| std::env::temp_dir()).join(APP);
        let _ = std::fs::create_dir_all(&d);
        d
    })
}

// ---------------- alerts ----------------

/// Windows shows the alerts of a portable app only when its name is registered for the user (no admin rights).
fn register_alerts(dir: &Path) -> Result<(), String> {
    let icon = dir.join("icon.png");
    if !icon.exists() { std::fs::write(&icon, include_bytes!("../icons/icon.png")).map_err(|e| err(&icon, e))?; }
    let key = CURRENT_USER.create(format!(r"Software\Classes\AppUserModelId\{APP_ID}")).map_err(|e| e.to_string())?;
    key.set_string("DisplayName", APP).map_err(|e| e.to_string())?;
    key.set_string("IconUri", icon.to_string_lossy().as_ref()).map_err(|e| e.to_string())
}

#[derive(Deserialize)]
struct Button { label: String, action: String }

#[derive(Clone, Serialize)]
struct Answer { id: String, action: String }

/// Show a Windows alert. `stay` keeps it on screen until it is answered. The answer arrives as the event "alert":
/// the action of the button, or "open" when the alert itself is clicked.
#[tauri::command(async)]
fn notify(app: AppHandle, id: String, title: String, body: String, buttons: Vec<Button>, stay: bool) -> Result<(), String> {
    register_alerts(DATA_DIR.get().ok_or("no data folder")?)?;
    let mut toast = Toast::new(APP_ID).title(&title).text1(&body);
    if stay && !buttons.is_empty() { toast = toast.scenario(Scenario::Reminder); }
    for b in &buttons { toast = toast.add_button(&b.label, &b.action); }
    toast.on_activated(move |action| {
        let action = action.unwrap_or_else(|| "open".into());
        if action == "open" { show_main(&app); }
        let _ = app.emit("alert", Answer { id: id.clone(), action });
        Ok(())
    }).show().map_err(|e| e.to_string())
}

// ---------------- startup, tray, window ----------------

fn exe_path() -> Result<PathBuf, String> { std::env::current_exe().map_err(|e| e.to_string()) }

/// Command in the startup list of the registry, if there is one.
fn run_entry() -> Option<String> { CURRENT_USER.open(RUN_KEY).and_then(|k| k.get_string(APP)).ok() }

/// Shortcut in the Startup folder of the user, the other place Windows starts apps from.
fn startup_link() -> Result<PathBuf, String> {
    let roaming = std::env::var("APPDATA").map_err(|e| e.to_string())?;
    Ok(Path::new(&roaming).join(r"Microsoft\Windows\Start Menu\Programs\Startup").join(format!("{APP}.lnk")))
}
fn write_link(link: &Path, exe: &Path) -> Result<(), String> {
    let folder = exe.parent().unwrap_or(exe);
    if let Some(d) = link.parent() { std::fs::create_dir_all(d).map_err(|e| err(d, e))?; }
    let make = || unsafe {
        let _ = CoInitializeEx(None, COINIT_APARTMENTTHREADED); // already done in the main thread: harmless
        let shell: IShellLinkW = CoCreateInstance(&ShellLink, None, CLSCTX_INPROC_SERVER)?;
        shell.SetPath(&HSTRING::from(exe))?;
        shell.SetArguments(&HSTRING::from(HIDDEN))?;
        shell.SetWorkingDirectory(&HSTRING::from(folder))?;
        shell.cast::<IPersistFile>()?.Save(&HSTRING::from(link), true)
    };
    make().map_err(|e: windows::core::Error| e.to_string())
}

fn set_run_entry(command: &str) -> Result<(), String> {
    CURRENT_USER.create(RUN_KEY).and_then(|k| k.set_string(APP, command)).map_err(|e| e.to_string())
}
fn run_command() -> Result<String, String> { Ok(format!("\"{}\" {HIDDEN}", exe_path()?.display())) }

#[tauri::command]
fn get_autostart() -> bool { run_entry().is_some() || startup_link().is_ok_and(|l| l.exists()) }

/// Start with Windows, hidden in the tray (current user only). Some computers do not let apps write in the startup list
/// of the registry; there, a shortcut in the Startup folder does the same.
#[tauri::command]
fn set_autostart(enabled: bool) -> Result<(), String> {
    let link = startup_link()?;
    if enabled {
        let Err(first) = set_run_entry(&run_command()?) else { return Ok(()) };
        return write_link(&link, &exe_path()?).map_err(|second| format!("{first} / {second}"));
    }
    if link.exists() { std::fs::remove_file(&link).map_err(|e| err(&link, e))?; }
    if run_entry().is_some() {
        CURRENT_USER.create(RUN_KEY).and_then(|k| k.remove_value(APP)).map_err(|e| e.to_string())?;
    }
    Ok(())
}
/// A portable folder can move: point the startup entry to where the app is now.
fn refresh_autostart() -> Result<(), String> {
    if let Some(command) = run_entry() {
        let now = run_command()?;
        return if command == now { Ok(()) } else { set_run_entry(&now) };
    }
    let link = startup_link()?;
    if link.exists() { write_link(&link, &exe_path()?) } else { Ok(()) }
}

#[tauri::command]
fn show_window(app: AppHandle) { show_main(&app); }

fn show_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

fn tray_menu(app: &AppHandle, open: &str, quit: &str) -> tauri::Result<Menu<Wry>> {
    Menu::with_items(app, &[
        &MenuItem::with_id(app, "open", open, true, None::<&str>)?,
        &MenuItem::with_id(app, "quit", quit, true, None::<&str>)?,
    ])
}

/// Texts of the tray icon, in the language of the app.
#[tauri::command]
fn set_tray(app: AppHandle, open: String, quit: String, tooltip: String) -> Result<(), String> {
    let Some(tray) = app.tray_by_id("main") else { return Ok(()) };
    let menu = tray_menu(&app, &open, &quit).map_err(|e| e.to_string())?;
    tray.set_menu(Some(menu)).map_err(|e| e.to_string())?;
    tray.set_tooltip(Some(tooltip)).map_err(|e| e.to_string())
}

#[tauri::command]
fn quit_app(app: AppHandle) { app.exit(0); }

/// Let the interface save first. If it does not answer, quit anyway.
fn ask_to_quit(app: &AppHandle) {
    if QUITTING.swap(true, Ordering::Relaxed) { return; }
    let app = app.clone();
    let _ = app.emit("quit", ());
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_secs(3));
        app.exit(0);
    });
}

/// One app per data folder, so two copies never overwrite each other. A second launch asks the first to show itself.
fn single_instance(dir: &Path) -> bool {
    let mut o = OpenOptions::new();
    o.write(true).create(true).truncate(false);
    {
        use std::os::windows::fs::OpenOptionsExt;
        o.share_mode(0);
    }
    match o.open(dir.join("instance.lock")) {
        Ok(f) => { let _ = INSTANCE_LOCK.set(f); true }
        Err(_) => { let _ = std::fs::write(dir.join("show.request"), b"1"); false }
    }
}

/// The clock of the app: a hidden webview slows its own timers down. Emits "tick" every 15 s and answers second launches.
fn start_clock(app: AppHandle, dir: PathBuf) {
    std::thread::spawn(move || {
        for n in 1u64.. {
            std::thread::sleep(Duration::from_millis(500));
            if std::fs::remove_file(dir.join("show.request")).is_ok() { show_main(&app); }
            if n % 30 == 0 { let _ = app.emit("tick", ()); }
        }
    });
}

fn main() {
    // DueTray.exe --startup on|off: change the start with Windows and quit
    let args: Vec<String> = std::env::args().skip(1).collect();
    if let [flag, value] = args.as_slice() {
        if flag == "--startup" { std::process::exit(set_autostart(value == "on").is_err() as i32); }
    }
    let dir = resolve_data_dir();
    if !single_instance(&dir) { return; }
    let _ = std::fs::remove_file(dir.join("show.request"));
    let _ = DATA_DIR.set(dir.clone());
    let hidden = args.iter().any(|a| a == HIDDEN);
    let _ = refresh_autostart();
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            read_data, write_data, list_data, remove_data, read_copy, write_copy,
            notify, get_autostart, set_autostart, show_window, set_tray, quit_app, open_url
        ])
        .setup(move |app| {
            let mut tray = TrayIconBuilder::with_id("main")
                .tooltip(APP)
                .menu(&tray_menu(app.handle(), "Open DueTray", "Quit")?)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, e| match e.id.as_ref() {
                    "open" => show_main(app),
                    "quit" => ask_to_quit(app),
                    _ => {}
                })
                .on_tray_icon_event(|tray, e| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = e {
                        show_main(tray.app_handle());
                    }
                });
            if let Some(icon) = app.default_window_icon() { tray = tray.icon(icon.clone()); }
            tray.build(app)?;
            WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                .title(APP)
                .inner_size(1040.0, 820.0)
                .min_inner_size(560.0, 480.0)
                .visible(!hidden)
                .data_directory(dir.join("webview"))
                .build()?;
            start_clock(app.handle().clone(), dir);
            Ok(())
        })
        .on_window_event(|window, event| {
            // Closing the window leaves the app in the tray: it has to be running to alert
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
                let _ = window.emit("hidden", ());
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running DueTray");
}
