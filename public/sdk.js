(function () {
    console.log('PushNitro: SDK initialized');

    // Get configuration from window.PushNitroConfig
    const config = window.PushNitroConfig || {};
    const API_BASE_URL = config.apiUrl || 'http://localhost:3000';
    const PUSH_NITRO_API = `${API_BASE_URL.replace(/\/$/, '')}/api/subscribe`;

    const VAPID_PUBLIC_KEY = 'BL26Bi5P3GtH3wN0LHxATC-4c5sxxFGG6Amb9vb7M7TcAPQUsyrAAH_ujNcdEpeUNfe0M9Nw5sLV_u70PQqV6UM';

    function urlBase64ToUint8Array(base64String) {
        const padding = '='.repeat((4 - base64String.length % 4) % 4);
        const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
        const rawData = window.atob(base64);
        const outputArray = new Uint8Array(rawData.length);
        for (let i = 0; i < rawData.length; ++i) {
            outputArray[i] = rawData.charCodeAt(i);
        }
        return outputArray;
    }

    async function registerServiceWorker() {
        if ('serviceWorker' in navigator && 'PushManager' in window) {
            try {
                const registration = await navigator.serviceWorker.register(`${API_BASE_URL.replace(/\/$/, '')}/sw.js`);
                console.log('PushNitro: Service Worker registered');
                return registration;
            } catch (err) {
                console.error('PushNitro: Service Worker registration failed', err);
            }
        } else {
            console.warn('PushNitro: Push notifications not supported in this browser');
        }
        return null;
    }

    async function subscribeUser() {
        console.log('PushNitro: Attempting to subscribe user...');
        const registration = await registerServiceWorker();
        if (!registration) return;

        try {
            const subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
            });

            console.log('PushNitro: User subscription success:', subscription);

            await fetch(PUSH_NITRO_API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    subscription,
                    userAgent: navigator.userAgent,
                    location: Intl.DateTimeFormat().resolvedOptions().timeZone
                }),
            });

            console.log('PushNitro: Subscription saved to backend');
        } catch (err) {
            console.error('PushNitro: Failed to subscribe user', err);
            alert('Push Notifications are blocked. Please enable them in your browser settings.');
        }
    }

    // Modal Popup for Subscription
    function showSubscriptionPopup() {
        if (Notification.permission === 'granted' || Notification.permission === 'denied') {
            console.log('PushNitro: Permission already handled:', Notification.permission);
            return;
        }

        console.log('PushNitro: Showing subscription popup');

        const overlay = document.createElement('div');
        overlay.id = 'pn-overlay';
        overlay.style.cssText = 'position: fixed; top: 0; left: 0; w-full; height: 100%; background: rgba(0,0,0,0.7); z-index: 999998; backdrop-filter: blur(5px); display: flex; align-items: center; justify-content: center;';

        const modal = document.createElement('div');
        modal.style.cssText = 'background: white; width: 90%; max-width: 450px; padding: 40px; border-radius: 24px; text-align: center; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5); font-family: sans-serif; position: relative; color: #1a1a1a;';

        modal.innerHTML = `
            <div style="background: #a855f7; width: 80px; height: 80px; border-radius: 20px; color: white; margin: 0 auto 24px; display: flex; align-items: center; justify-content: center; font-size: 40px; transform: rotate(-5deg);">🔔</div>
            <h2 style="font-size: 24px; font-weight: 800; margin-bottom: 12px; color: #111;">Stay in the Loop!</h2>
            <p style="color: #666; line-height: 1.6; margin-bottom: 30px; font-size: 16px;">Get real-time updates and exclusive deals delivered straight to your desktop. No spam, ever.</p>
            <div style="display: flex; flex-direction: column; gap: 12px;">
                <button id="pn-subscribe-btn" style="background: #a855f7; color: white; border: none; padding: 16px; border-radius: 12px; cursor: pointer; font-weight: bold; font-size: 16px; transition: all 0.2s; box-shadow: 0 4px 14px rgba(168, 85, 247, 0.4);">
                    Yes, Enable Notifications
                </button>
                <button id="pn-skip-btn" style="background: transparent; color: #999; border: none; padding: 10px; cursor: pointer; font-size: 14px; font-weight: 500;">
                    No thanks, maybe later
                </button>
            </div>
            <div style="position: absolute; top: 15px; right: 20px; color: #ccc; cursor: pointer; font-size: 24px;" id="pn-close-x">✕</div>
        `;

        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        const close = () => { overlay.remove(); };

        document.getElementById('pn-subscribe-btn').onclick = () => {
            subscribeUser().then(close);
        };
        document.getElementById('pn-skip-btn').onclick = close;
        document.getElementById('pn-close-x').onclick = close;
    }

    // Start checking for permission after a short delay (0.5s instead of 3s)
    setTimeout(showSubscriptionPopup, 500);

    // Expose subscribe function for manual button usage
    window.PushNitro = {
        subscribe: subscribeUser,
        showPopup: showSubscriptionPopup
    };
})();
