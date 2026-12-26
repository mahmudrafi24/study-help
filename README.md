# StudyHelp · Student website

Install dependencies with `npm ci` using Node.js 22+. Choose one way to run the student site at http://localhost:5173.

- For live development, run `go run . serve` in the backend directory and `npm run dev` here.
- For the [combined Go development server](https://github.com/mahmudrafi24/study-help-backend#local-setup), run `npm run build` here before starting `go run . dev` in the backend. Rebuild after frontend changes and refresh the browser. The root symlinks for `index.html`, `_next` and `assets` point into `out/`. This mode already uses port 5173, so leave `npm run dev` stopped.

Select Student and sign up. Search by subject or title, start an exam, and watch for the Saved indicator before leaving. The timer continues while away. Resume from In progress. Results includes scores and explanations. The Admin link opens the independent [admin website](https://github.com/mahmudrafi24/study-help-admin).

For deployment, set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_ADMIN_URL` to the HTTPS API and admin origins without trailing slashes before running `npm run build`. Publish the generated `out/` directory on a static host. Preview it locally with `python3 -m http.server 5173 --directory out`. The defaults are http://localhost:8000 and http://localhost:5174 respectively. Set STUDENT_ORIGIN on the API to this site's exact origin. These build variables are public. Keep secrets on the API server.

## Design

Adapted from [Secure Course (Community)](https://www.figma.com/design/VFVNL9xqpThztQvQFB76u7/Secure-Course--Community-?node-id=0-1). The design's [login artwork](https://unsplash.com/photos/75xPHEQBmvA) and exported icons are local. Account initials replace the sample profile photo. The interface uses Abril Fatface, Poppins and Roboto from Google Fonts with licenses in public/assets. Each website includes a copy of the shared UI and styles so it can ship independently.
