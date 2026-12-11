# Task Planner

A task manager built with HTML, CSS and plain JavaScript (ES6+). No build step or installation.

## Features
- Create, edit and delete tasks, with undo for deletions
- Work, Personal and Study categories, and due dates
- Mark tasks complete, with a highlighter animation
- Filter by All, Active, Completed or category, and search by title
- Drag-and-drop reordering (arrow keys also work)
- Tasks saved in `localStorage`
- Light and dark mode

## Run it
Open `index.html` in a browser.

## How it works
Tasks are held in a `tasks` array. `saveToLocalStorage()` writes it after each change, and `loadFromLocalStorage()` restores it when the page loads.

## Files
- `index.html`: page structure
- `style.css`: layout, themes and animations
- `script.js`: task state, storage, rendering and events
