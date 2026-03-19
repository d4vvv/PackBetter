const { withAppDelegate } = require("expo/config-plugins");

const withDarkWindow = (config) => {
  return withAppDelegate(config, (mod) => {
    let contents = mod.modResults.contents;

    const target = "window = UIWindow(frame: UIScreen.main.bounds)";
    const replacement = `window = UIWindow(frame: UIScreen.main.bounds)\n    window?.backgroundColor = UIColor(red: 0.039, green: 0.039, blue: 0.039, alpha: 1.0)`;

    if (contents.includes(target) && !contents.includes("window?.backgroundColor")) {
      contents = contents.replace(target, replacement);
    }

    mod.modResults.contents = contents;
    return mod;
  });
};

module.exports = withDarkWindow;
