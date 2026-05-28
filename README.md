# AetherStudy 🌌

A premium, responsive Student Study Planner & Pomodoro Timer designed to help students organize their studies, stay focused, and track their academic progress. Built with a gorgeous modern dark theme, smooth glassmorphism aesthetics, dynamic micro-animations, and complete LocalStorage persistence.

## Features
- **Dashboard Hub**: Displays focus streaks, total focus time, task completion metrics, and motivational quotes.
- **Subject & Task Manager**: Categorize tasks by subjects with colors and custom priorities, featuring a beautiful checklist with visual feedback.
- **Glassmorphic Pomodoro Timer**: Visual countdown ring, customizable durations, task binding, sound chime notification, and tab titles displaying active timer state.
- **Visual Analytics**: Interactive performance graphs (weekly study hours, subject time distribution) built with Chart.js.
- **Completely Serverless**: Everything runs inside your browser. No databases or logins required; all data is securely saved in your browser's local storage.

---

## 🚀 How to Run Locally
You can run this application instantly in two ways:

### Method 1: Open Directly
Simply double-click the [index.html](index.html) file in your web browser.

### Method 2: Local Web Server (Recommended)
If you want to run a local web server, use `npx`:
```bash
# Run this command in the project directory
npx serve .
```
Then open `http://localhost:3000` (or the port specified by the command) in your browser.

---

## 🌐 How to Deploy to Netlify
AetherStudy is 100% compatible with Netlify's instant deployment.

### Option 1: Drag and Drop (Easiest)
1. Go to [Netlify Drop](https://app.netlify.com/drop).
2. Compress the `aether-study` folder into a `.zip` file, or simply drag and drop the folder directly onto the upload box.
3. Your app is live in seconds!

### Option 2: Connect to Git (Automatic Updates)
1. Push the contents of the `aether-study` folder to a new GitHub, GitLab, or Bitbucket repository.
2. Log in to Netlify, click **Add new site**, and select **Import an existing project**.
3. Choose your repository.
4. Leave the **Build command** and **Publish directory** fields empty (since this is a pure static site with no build step).
5. Click **Deploy**, and Netlify will automatically build and redeploy your app every time you push changes to your repository!
