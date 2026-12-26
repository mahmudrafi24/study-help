# StudyHelp · Student website

[Run all three projects locally](https://github.com/mahmudrafi24/study-help-backend#local-setup) or run this site independently with `python3 -m http.server 5173 --bind 127.0.0.1`. Open http://localhost:5173 with the API running.

Select Student and sign up. Search by subject or title, start an exam, and watch for the Saved indicator before leaving. The timer continues while away. Resume from In progress. Results includes scores and explanations. The Admin link opens the independent [admin website](https://github.com/mahmudrafi24/study-help-admin).

Deploy as a static site without a build step. Set apiURL and adminURL in config.js to the HTTPS API and admin origins without trailing slashes. Set STUDENT_ORIGIN on the API to this site's exact origin. Never store secrets in config.js.

## Design

Adapted from [Secure Course (Community)](https://www.figma.com/design/VFVNL9xqpThztQvQFB76u7/Secure-Course--Community-?node-id=0-1). The design's [login artwork](https://unsplash.com/photos/75xPHEQBmvA) and exported icons are local. Account initials replace the sample profile photo. The interface uses Abril Fatface, Poppins and Roboto from Google Fonts with licenses in assets. Each website includes a copy of the shared UI and styles so it can ship independently.
