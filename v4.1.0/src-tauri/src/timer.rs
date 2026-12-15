use std::sync::{Arc, Condvar, Mutex};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, Manager, State};

#[derive(Debug, Default)]
struct AlarmControl {
    generation: u64,
    deadline: Option<Instant>,
    bring_to_front: bool,
    shutdown: bool,
}

/// Native Rust background watchdog for Smart Focus Timer.
/// Immune to WebView/Chromium background tab throttling and occlusion suspension
/// so the window ALWAYS surfaces over fullscreen apps at the exact completion instant.
pub struct FocusAlarmState {
    inner: Arc<(Mutex<AlarmControl>, Condvar)>,
}

impl FocusAlarmState {
    pub fn spawn(app: AppHandle) -> Self {
        let inner = Arc::new((Mutex::new(AlarmControl::default()), Condvar::new()));
        let worker_inner = Arc::clone(&inner);

        std::thread::Builder::new()
            .name("daymark-focus-alarm".to_string())
            .spawn(move || {
                Self::run_loop(worker_inner, move |bring_to_front| {
                    let triggered_at_ms = SystemTime::now()
                        .duration_since(UNIX_EPOCH)
                        .map(|d| d.as_millis() as u64)
                        .unwrap_or(0);

                    if bring_to_front {
                        let app_for_ui = app.clone();
                        let _ = app.run_on_main_thread(move || {
                            if let Some(win) = app_for_ui.get_webview_window("main") {
                                let _ = crate::window_ctrl::bring_window_to_front_impl(&win, true);
                            }
                        });
                    }

                    let _ = app.emit(
                        "daymark://focus-timer-complete",
                        serde_json::json!({ "triggeredAtMs": triggered_at_ms }),
                    );
                });
            })
            .expect("failed to spawn daymark focus alarm thread");

        Self { inner }
    }

    fn run_loop<F>(shared: Arc<(Mutex<AlarmControl>, Condvar)>, on_fire: F)
    where
        F: Fn(bool),
    {
        let (lock, cvar) = &*shared;
        let mut guard = match lock.lock() {
            Ok(g) => g,
            Err(poisoned) => poisoned.into_inner(),
        };

        loop {
            if guard.shutdown {
                break;
            }

            let Some(deadline) = guard.deadline else {
                guard = match cvar.wait(guard) {
                    Ok(g) => g,
                    Err(poisoned) => poisoned.into_inner(),
                };
                continue;
            };

            let now = Instant::now();
            if now >= deadline {
                let bring = guard.bring_to_front;
                guard.deadline = None;
                drop(guard);
                on_fire(bring);
                guard = match lock.lock() {
                    Ok(g) => g,
                    Err(poisoned) => poisoned.into_inner(),
                };
                continue;
            }

            let wait_dur = deadline.saturating_duration_since(now);
            let result = match cvar.wait_timeout(guard, wait_dur) {
                Ok(r) => r,
                Err(poisoned) => poisoned.into_inner(),
            };
            guard = result.0;
        }
    }

    pub fn schedule(&self, remaining_ms: u64, bring_to_front: bool) {
        let (lock, cvar) = &*self.inner;
        let mut guard = match lock.lock() {
            Ok(g) => g,
            Err(poisoned) => poisoned.into_inner(),
        };
        guard.generation = guard.generation.wrapping_add(1);
        guard.deadline = Some(Instant::now() + Duration::from_millis(remaining_ms));
        guard.bring_to_front = bring_to_front;
        cvar.notify_all();
    }

    pub fn cancel(&self) {
        let (lock, cvar) = &*self.inner;
        let mut guard = match lock.lock() {
            Ok(g) => g,
            Err(poisoned) => poisoned.into_inner(),
        };
        guard.generation = guard.generation.wrapping_add(1);
        guard.deadline = None;
        cvar.notify_all();
    }
}

#[tauri::command]
pub fn schedule_focus_alarm(
    state: State<'_, FocusAlarmState>,
    remaining_ms: u64,
    bring_to_front: bool,
) -> Result<(), String> {
    // Clamp to max 24h to guard against malformed inputs
    let safe_ms = remaining_ms.min(86_400_000);
    state.schedule(safe_ms, bring_to_front);
    Ok(())
}

#[tauri::command]
pub fn cancel_focus_alarm(state: State<'_, FocusAlarmState>) -> Result<(), String> {
    state.cancel();
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicUsize, Ordering};

    #[test]
    fn test_watchdog_fires_and_respects_cancel() {
        let shared = Arc::new((Mutex::new(AlarmControl::default()), Condvar::new()));
        let worker_shared = Arc::clone(&shared);
        let fired = Arc::new(AtomicUsize::new(0));
        let fired_worker = Arc::clone(&fired);

        let handle = std::thread::spawn(move || {
            FocusAlarmState::run_loop(worker_shared, move |_bring| {
                fired_worker.fetch_add(1, Ordering::SeqCst);
            });
        });

        let alarm = FocusAlarmState {
            inner: Arc::clone(&shared),
        };

        // Schedule and cancel before expiry -> must NOT fire
        alarm.schedule(80, true);
        std::thread::sleep(Duration::from_millis(20));
        alarm.cancel();
        std::thread::sleep(Duration::from_millis(100));
        assert_eq!(fired.load(Ordering::SeqCst), 0);

        // Schedule short alarm -> must fire once
        alarm.schedule(35, true);
        std::thread::sleep(Duration::from_millis(120));
        assert_eq!(fired.load(Ordering::SeqCst), 1);

        // Shut down cleanly
        {
            let (lock, cvar) = &*shared;
            let mut g = lock.lock().unwrap();
            g.shutdown = true;
            cvar.notify_all();
        }
        handle.join().unwrap();
    }
}
