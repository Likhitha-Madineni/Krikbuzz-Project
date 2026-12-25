/** Android browsers only allow notifications through the service worker, so prefer it when there is one. */
export async function showNotification(title, options) {
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) {
      await registration.showNotification(title, options);
    } else {
      new Notification(title, options);
    }
  } catch {
    // Notifications are blocked or unsupported here
  }
}
