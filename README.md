Budget Tracker (Flask)

Overview

This is a simple, accessible budget tracker web app built with Flask and SQLAlchemy. Users can:

- Add, list, edit, and delete incomes and expenditures
- View totals and the difference on the homepage
- Create, edit, or delete a single savings goal and see progress toward it

Tech stack

- Python 3.10+
- Flask, Flask-WTF, Flask-SQLAlchemy
- SQLite (development)

Setup

1) Create and activate a virtual environment

```
python3 -m venv .venv
source .venv/bin/activate
```

2) Install dependencies

```
pip install -r requirements.txt
```

3) Run the app (development)

```
export FLASK_APP=app
export FLASK_ENV=development
flask run
```

The app will create `instance/budget.db` on first run.

Project structure

```
Budget_Tracker/
  app.py
  models.py
  forms.py
  requirements.txt
  README.md
  instance/
    budget.db (auto-created)
  templates/
    base.html
    index.html
    incomes/
      list.html
      form.html
    expenditures/
      list.html
      form.html
    goal/
      manage.html
  static/
    css/
      styles.css
    js/
      validation.js
```

Accessibility notes

- Semantic HTML, labeled form fields, sufficient color contrast, focus styles
- Client-side validation with ARIA live regions, plus server-side validation
- Keyboard-accessible navigation

License

This project uses open-source libraries under their respective licenses. Add attributions in templates if you include any non-CC images or icons.


