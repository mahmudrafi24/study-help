import {
  $,
  api,
  esc,
  shell,
  profile,
  stats,
  recent,
  tasks,
  mean,
  date,
  score,
  showError,
} from "./ui.js";

const links = [
  ["dashboard", "dashboard", "Dashboard"],
  ["profile", "profile", "Profile"],
  ["practice", "register", "Practice"],
  ["active", "schedule", "In progress"],
  ["results", "results", "Results"],
];
let user,
  timer,
  routeVersion = 0;
let pending = Promise.resolve();

function examRow(exam, i) {
  const running = Boolean(exam.started);
  const completed = Boolean(exam.finished);
  const href = running ? "attempt/" : "exam/";
  const status = completed ? score(exam) + "%" : running ? "Resume" : exam.minutes + " min";
  const detail = completed
    ? date(exam.finished)
    : running
      ? exam.answered + "/" + exam.count + " answered"
      : exam.count + (exam.count === 1 ? " question" : " questions");
  return `<a class="tile ${["purple", "green"][i] || ""}" href="#${href}${exam.id}">
    <span><small>${esc(exam.subject)}</small><b>${esc(exam.title)}</b>${detail}</span>
    <span>${status}<small>${completed ? "Review" : running ? "Timed" : "Practice"}</small></span></a>`;
}

function review(item) {
  return `<div class="stack quiz"><div class="row"><h2>${esc(item.title)}</h2>
    <strong>${item.correct} / ${item.count} correct · ${score(item)}%</strong></div>
    ${item.questions
      .map((q, i) => {
        const chosen = item.answers[i];
        const status = chosen === q.correct ? "Correct" : chosen === null ? "Skipped" : "Incorrect";
        return `<section class="panel"><small>Question ${i + 1} · ${status}</small>
        <h2>${esc(q.prompt)}</h2><p>Your answer · ${esc(q.choices[chosen] ?? "Unanswered")}</p>
        <b>Correct answer · ${esc(q.choices[q.correct])}</b><p>${esc(q.explanation)}</p></section>`;
      })
      .join("")}
    <a class="primary" href="#results">All results</a></div>`;
}

function runExam(item, version) {
  let index = Math.max(0, item.answers.indexOf(null));
  const deadline = Date.now() + (item.deadline - item.serverTime) * 1000;
  let submitting = false;
  let lastSave = 0;
  function save(submit) {
    const sequence = ++lastSave;
    const data = { answers: [...item.answers], submit };
    if (submit) {
      submitting = true;
      $("#quiz")
        .querySelectorAll("input,button")
        .forEach((el) => (el.disabled = true));
      clearInterval(timer);
    }
    $("#status").textContent = submit ? "Submitting…" : "Saving…";
    const request = pending.then(() => api("/attempts/" + item.id, "PUT", data));
    pending = request
      .then((result) => {
        if (version !== routeVersion) return;
        if (result.finished) {
          clearInterval(timer);
          render();
        } else if (!submitting && sequence === lastSave) {
          $("#status").textContent = "Saved";
          $("#retry").hidden = true;
        }
      })
      .catch((error) => {
        if (version !== routeVersion || sequence !== lastSave) return;
        showError(error);
        $("#status").textContent = "Save failed. Retry before time runs out.";
        $("#retry").hidden = false;
        $("#retry").disabled = false;
        $("#retry").onclick = () => {
          $("#retry").hidden = true;
          save(submit);
        };
      });
  }
  function tick() {
    const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    $("#timer").textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0") + " left";
    if (!left && !submitting) save(true);
  }
  function question() {
    const q = item.questions[index];
    $("#question").innerHTML = `<small>Question ${index + 1} of ${item.count}</small>
      <progress aria-label="Question number" max="${item.count}" value="${index + 1}"></progress>
      <h2 tabindex="-1">${esc(q.prompt)}</h2>${q.choices
        .map(
          (choice, j) =>
            `<label class="answer"><input name="choice" type="radio" value="${j}" ${item.answers[index] === j ? "checked" : ""}><span>${esc(choice)}</span></label>`,
        )
        .join("")}
      <div class="row"><button id="prev" class="secondary" ${index ? "" : "disabled"}>Previous</button>
      <button id="next" class="primary">${index + 1 === item.count ? "Submit exam" : "Next"}</button></div>`;
    $("#question").onchange = (e) => {
      item.answers[index] = Number(e.target.value);
      save(false);
    };
    $("#prev").onclick = () => {
      index--;
      question();
    };
    $("#next").onclick = () => {
      if (index + 1 < item.count) {
        index++;
        question();
        return;
      }
      const skipped = item.answers.filter((x) => x === null).length;
      if (confirm(`Submit this exam? ${skipped} unanswered. Your score will be final.`)) save(true);
    };
    $("#question h2").focus({ preventScroll: true });
  }
  question();
  timer = setInterval(tick, 500);
  tick();
}

async function render() {
  const version = ++routeVersion;
  clearInterval(timer);
  const [page, rawId] = location.hash.slice(1).split("/");
  await pending;
  if (version !== routeVersion) return;
  user ??= await api("/me");
  const id = Number(rawId);
  const [exams, history, item] = await Promise.all([
    api("/exams"),
    api("/attempts"),
    page === "attempt" ? api("/attempts/" + id) : null,
  ]);
  if (version !== routeVersion) return;
  const active = history.filter((r) => !r.finished);
  const finished = history.filter((r) => r.finished);
  const available = exams.filter((e) => !active.some((r) => r.exam_id === e.id));
  const activity = recent(
    history.map((r) => [
      r.title,
      r.finished ? score(r) + "% · " + date(r.finished) : "Started " + date(r.started),
    ]),
  );
  const title = links.find((l) => l[0] === page)?.[2] || "Dashboard";
  const show = (content, heading = title) =>
    shell(user, links, page || "dashboard", heading, content, activity);
  const listing = (rows, message) => rows.map(examRow).join("") || `<p>${message}</p>`;
  if (page === "profile") {
    show(profile(user));
    $("#editPassword").onclick = () => $("#password").click();
  } else if (page === "attempt") {
    if (item.finished) return show(review(item), "Exam review");
    show(
      `<section class="panel quiz" id="quiz"><div class="row"><b>${esc(item.title)}</b>
      <span id="timer"></span></div><div class="stack" id="question"></div>
      <small id="status" role="status">Answers save automatically</small><button class="secondary" hidden id="retry">Retry</button></section>`,
      "Practice exam",
    );
    runExam(item, version);
  } else if (page === "exam") {
    const existing = active.find((r) => r.exam_id === id);
    if (existing) return location.replace("#attempt/" + existing.id);
    const exam = exams.find((e) => e.id === id);
    if (!exam) return show('<a class="secondary" href="#practice">Exam unavailable. Return to practice.</a>');
    show(
      `<section class="panel quiz"><small>${esc(exam.subject)}</small><h2>${esc(exam.title)}</h2>
      <p>${exam.count} questions · ${exam.minutes} min · One correct answer per question</p>
      <p>The timer keeps running if you leave. When time runs out, your saved answers count toward your score.</p>
      <div class="row"><a href="#practice">Back to practice</a><button class="primary" id="start">Start exam</button></div></section>`,
      "Exam overview",
    );
    $("#start").onclick = async (e) => {
      e.target.disabled = true;
      try {
        location.replace("#attempt/" + (await api("/exams/" + id + "/start", "POST")).id);
      } finally {
        e.target.disabled = false;
      }
    };
  } else if (page === "practice") {
    show(`<section class="panel"><input type="search" aria-label="Find exams" placeholder="Search subjects or exams">
      <div id="list" class="stack"></div></section>`);
    $("input").oninput = () => {
      const term = $("input").value.trim().toLowerCase();
      $("#list").innerHTML = listing(
        [...active, ...available].filter((e) => (e.subject + " " + e.title).toLowerCase().includes(term)),
        term ? "No matching exams." : "No published exams yet.",
      );
    };
    $("input").oninput();
  } else if (page === "results" || page === "active") {
    show(
      `<section class="panel">${
        page === "results"
          ? listing(finished, "Finish a practice exam to see your results.")
          : listing(active, "No exams in progress.")
      }<a class="secondary" href="#practice">Browse practice exams</a></section>`,
    );
  } else {
    const first = active[0];
    const todo = [
      first
        ? [
            "attempt/" + first.id,
            "Continue " + first.title,
            first.answered + " of " + first.count + " answered",
          ]
        : ["practice", "Choose a practice exam", exams.length + " available"],
      finished.length
        ? ["attempt/" + finished[0].id, "Review your latest answers", finished[0].title]
        : ["results", "Check your results", "View scores and explanations"],
      first
        ? ["practice", "Browse other exams", "All subjects"]
        : ["profile", "Check your profile", user.email],
    ];
    show(`<div class="columns"><div class="stack">
      ${stats([
        ["Total Exams", exams.length, new Set(exams.map((e) => e.subject)).size + " subjects"],
        ["Average Score", mean(finished), finished.length + " completed"],
        ["In Progress", active.length, "Timed exams"],
      ])}
      <section class="panel"><div class="row"><h2>Practice Exams</h2><a href="#practice">View all</a></div>
      ${first ? "<p>In progress</p>" + active.slice(0, 2).map(examRow).join("") : ""}
      <p>Available</p>${listing(available.slice(0, 4), "No other exams available.")}</section></div>
      <div>${activity}${tasks(todo)}</div></div>`);
  }
}
export function mountStudent() {
  function handleError(event) {
    showError(event.reason);
    if (!$("#app").children.length) {
      $("#app").innerHTML =
        '<div class="panel"><h2>Could not load StudyHelp</h2><button class="primary">Try again</button></div>';
      $("#app button").onclick = () => location.reload();
    }
  }

  window.addEventListener("unhandledrejection", handleError);
  window.addEventListener("hashchange", render);
  render();
  return () => {
    routeVersion++;
    clearInterval(timer);
    window.removeEventListener("hashchange", render);
    window.removeEventListener("unhandledrejection", handleError);
    document.onclick = null;
    document.onkeydown = null;
    user = undefined;
  };
}
