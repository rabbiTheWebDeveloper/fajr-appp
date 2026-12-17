// The app's settings live in app.json; this file only adds what depends on files that may not exist yet.
//
// google-services.json (from the Firebase console, Android app "io.fajracademy.app") lets the phone receive
// push notifications from the server: the 2 PM / 8 PM class summaries and "your teacher started the class".
// Put it next to this file and rebuild. Without it the app still builds and still sets its own class reminders.
const fs = require("fs");
const path = require("path");

module.exports = ({ config }) => {
  const googleServices = "./google-services.json";
  if (fs.existsSync(path.join(__dirname, googleServices))) {
    config.android = { ...config.android, googleServicesFile: googleServices };
  }
  return config;
};
