use tauri::WebviewWindow;

#[cfg(target_os = "windows")]
mod win32 {
    use std::ffi::c_void;
    use std::ptr::null_mut;

    type Hwnd = *mut c_void;
    type Bool = i32;
    type Dword = u32;
    type Uint = u32;

    const SW_SHOW: i32 = 5;
    const SW_RESTORE: i32 = 9;
    const HWND_TOPMOST: Hwnd = (-1isize) as Hwnd;
    const HWND_NOTOPMOST: Hwnd = (-2isize) as Hwnd;
    const SWP_NOSIZE: Uint = 0x0001;
    const SWP_NOMOVE: Uint = 0x0002;
    const SWP_SHOWWINDOW: Uint = 0x0040;
    const ASFW_ANY: Dword = 0xFFFF_FFFF;

    #[link(name = "user32")]
    extern "system" {
        fn IsIconic(hwnd: Hwnd) -> Bool;
        fn ShowWindow(hwnd: Hwnd, n_cmd_show: i32) -> Bool;
        fn GetForegroundWindow() -> Hwnd;
        fn GetWindowThreadProcessId(hwnd: Hwnd, lpdw_process_id: *mut Dword) -> Dword;
        fn AttachThreadInput(id_attach: Dword, id_attach_to: Dword, f_attach: Bool) -> Bool;
        fn AllowSetForegroundWindow(dw_process_id: Dword) -> Bool;
        fn BringWindowToTop(hwnd: Hwnd) -> Bool;
        fn SetForegroundWindow(hwnd: Hwnd) -> Bool;
        fn SetActiveWindow(hwnd: Hwnd) -> Hwnd;
        fn SetWindowPos(
            hwnd: Hwnd,
            hwnd_insert_after: Hwnd,
            x: i32,
            y: i32,
            cx: i32,
            cy: i32,
            u_flags: Uint,
        ) -> Bool;
    }

    #[link(name = "kernel32")]
    extern "system" {
        fn GetCurrentThreadId() -> Dword;
    }

    /// Aggressively brings a window above fullscreen/background applications on Windows.
    /// Uses HWND_TOPMOST + AttachThreadInput + SetForegroundWindow so Windows'
    /// Foreground Lock Timeout cannot swallow the focus request.
    pub fn force_foreground_over_fullscreen(hwnd: Hwnd, keep_topmost: bool) {
        if hwnd.is_null() {
            return;
        }
        unsafe {
            if IsIconic(hwnd) != 0 {
                ShowWindow(hwnd, SW_RESTORE);
            } else {
                ShowWindow(hwnd, SW_SHOW);
            }

            // Promote to HWND_TOPMOST first so the window surfaces above borderless
            // fullscreen browsers, video players, and apps.
            SetWindowPos(
                hwnd,
                HWND_TOPMOST,
                0,
                0,
                0,
                0,
                SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW,
            );

            let fg_hwnd = GetForegroundWindow();
            let cur_tid = GetCurrentThreadId();
            let fg_tid = if !fg_hwnd.is_null() {
                GetWindowThreadProcessId(fg_hwnd, null_mut())
            } else {
                0
            };

            let attached = fg_tid != 0 && fg_tid != cur_tid && AttachThreadInput(cur_tid, fg_tid, 1) != 0;

            AllowSetForegroundWindow(ASFW_ANY);
            BringWindowToTop(hwnd);
            SetForegroundWindow(hwnd);
            SetActiveWindow(hwnd);

            if attached {
                AttachThreadInput(cur_tid, fg_tid, 0);
            }

            if !keep_topmost {
                SetWindowPos(
                    hwnd,
                    HWND_NOTOPMOST,
                    0,
                    0,
                    0,
                    0,
                    SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW,
                );
            }
        }
    }

    pub fn clear_topmost(hwnd: Hwnd) {
        if hwnd.is_null() {
            return;
        }
        unsafe {
            SetWindowPos(
                hwnd,
                HWND_NOTOPMOST,
                0,
                0,
                0,
                0,
                SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW,
            );
        }
    }
}

#[cfg(desktop)]
pub fn bring_window_to_front_impl(window: &WebviewWindow, pin_on_top: bool) -> Result<(), String> {
    let _ = window.show();
    let _ = window.unminimize();
    let _ = window.set_always_on_top(true);

    #[cfg(target_os = "windows")]
    {
        if let Ok(hwnd) = window.hwnd() {
            win32::force_foreground_over_fullscreen(hwnd.0 as *mut std::ffi::c_void, pin_on_top);
        }
    }

    let _ = window.set_focus();
    let _ = window.request_user_attention(Some(tauri::UserAttentionType::Critical));

    if !pin_on_top {
        let win_clone = window.clone();
        std::thread::spawn(move || {
            std::thread::sleep(std::time::Duration::from_millis(1200));
            let _ = win_clone.set_always_on_top(false);
        });
    }

    Ok(())
}

#[cfg(not(desktop))]
#[allow(dead_code)]
pub fn bring_window_to_front_impl(_window: &WebviewWindow, _pin_on_top: bool) -> Result<(), String> {
    Ok(())
}

#[tauri::command]
pub fn toggle_fullscreen(window: WebviewWindow) -> Result<bool, String> {
    #[cfg(desktop)]
    {
        let currently_fs = window.is_fullscreen().map_err(|e| e.to_string())?;
        let next = !currently_fs;
        window.set_fullscreen(next).map_err(|e| e.to_string())?;
        Ok(next)
    }
    #[cfg(not(desktop))]
    {
        let _ = window;
        Ok(false)
    }
}

#[tauri::command]
pub fn is_fullscreen(window: WebviewWindow) -> Result<bool, String> {
    #[cfg(desktop)]
    {
        window.is_fullscreen().map_err(|e| e.to_string())
    }
    #[cfg(not(desktop))]
    {
        let _ = window;
        Ok(false)
    }
}

#[tauri::command]
pub fn bring_to_front_urgent(
    window: WebviewWindow,
    pin_on_top: Option<bool>,
) -> Result<(), String> {
    bring_window_to_front_impl(&window, pin_on_top.unwrap_or(true))
}

#[tauri::command]
pub fn release_urgent_topmost(window: WebviewWindow) -> Result<(), String> {
    #[cfg(desktop)]
    {
        #[cfg(target_os = "windows")]
        {
            if let Ok(hwnd) = window.hwnd() {
                win32::clear_topmost(hwnd.0 as *mut std::ffi::c_void);
            }
        }
        let _ = window.set_always_on_top(false);
        let _ = window.request_user_attention(None);
    }
    #[cfg(not(desktop))]
    {
        let _ = window;
    }
    Ok(())
}
