# WORKORA — redirect only

The single official WORKORA link is:

https://attendance-app-ba9aa.web.app/

This GitHub Pages repository is no longer a second app entry point. It only:

1. Routes old mirror installs through same-origin `legacy/` rescue.
2. Lets origin-bound offline queues and Firestore pending writes sync.
3. Redirects to the official Firebase link when nothing remains pending.

Do not publish new app versions here. Production app deploys go to Firebase Hosting only.
