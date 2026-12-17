
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate
} from "react-router-dom";

import { useAuth } from "./AuthContext.jsx";
import { apiRequest } from "./api.js";

// Protect dashboard from unauthenticated users
function ProtectedRoute({ children }) {
  const { token } = useAuth();

  return token
    ? children
    : <Navigate to="/login" replace />;
}

// Login and signup page
function AuthPage({ mode }) {
  const isSignup = mode === "signup";
  const { token, login, signup } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (token) {
    return <Navigate to="/dashboard" replace />;
  }

  function update(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value
    });
  }

  async function submit(event) {
    event.preventDefault();
    setError("");

    if (isSignup && form.name.trim().length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Enter a valid email address.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setBusy(true);

    try {
      if (isSignup) {
        await signup(form);
      } else {
        await login({
          email: form.email,
          password: form.password
        });
      }

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-panel">
        <Link className="brand" to="/">
          TaskFlow<span>.</span>
        </Link>

        <div className="auth-copy">
          <p className="eyebrow">YOUR PERSONAL WORKSPACE</p>

          <h1>
            {isSignup
              ? "Create your account"
              : "Welcome back"}
          </h1>

          <p className="muted">
            {isSignup
              ? "Start organizing your day, one task at a time."
              : "Sign in to continue managing your tasks."}
          </p>
        </div>

        <form onSubmit={submit} className="auth-form">
          {isSignup && (
            <label>
              Full name
              <input
                name="name"
                value={form.name}
                onChange={update}
                placeholder="Your name"
                autoComplete="name"
                required
              />
            </label>
          )}

          <label>
            Email address
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={update}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>

          <label>
            Password
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={update}
              placeholder="At least 8 characters"
              minLength={8}
              autoComplete={
                isSignup ? "new-password" : "current-password"
              }
              required
            />
          </label>

          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}

          <button
            className="primary-button full-width"
            disabled={busy}
          >
            {busy
              ? "Please wait..."
              : isSignup
                ? "Create account"
                : "Sign in"}
          </button>
        </form>

        <p className="auth-switch">
          {isSignup
            ? "Already have an account?"
            : "New to TaskFlow?"}{" "}

          <Link to={isSignup ? "/login" : "/signup"}>
            {isSignup ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </section>

      <aside className="auth-aside">
        <div className="aside-orb orb-one"></div>
        <div className="aside-orb orb-two"></div>

        <div className="aside-content">
          <div className="check-art">✓</div>

          <h2>Make room for what matters.</h2>

          <p>
            Keep your plans clear, track your progress,
            and move through your day with confidence.
          </p>

          <div className="mini-task">
            <span className="mini-check">✓</span>
            <span>Plan your priorities</span>
            <b>01</b>
          </div>

          <div className="mini-task">
            <span className="mini-check">✓</span>
            <span>Focus on one thing</span>
            <b>02</b>
          </div>

          <div className="mini-task">
            <span className="mini-check">✓</span>
            <span>Celebrate progress</span>
            <b>03</b>
          </div>
        </div>
      </aside>
    </main>
  );
}

// Add and edit task form
function TaskForm({
  initialTask,
  onSave,
  onCancel,
  busy
}) {
  const [form, setForm] = useState({
    title: initialTask?.title || "",
    description: initialTask?.description || "",
    dueDate: initialTask?.dueDate
      ? new Date(initialTask.dueDate).toISOString().slice(0, 10)
      : ""
  });

  function update(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value
    });
  }

  function submit(event) {
    event.preventDefault();

    onSave({
      title: form.title.trim(),
      description: form.description.trim(),
      dueDate: form.dueDate || null
    });
  }

  return (
    <form className="task-form" onSubmit={submit}>
      <label>
        Task title
        <input
          name="title"
          value={form.title}
          onChange={update}
          maxLength={100}
          placeholder="e.g. Complete project report"
          required
          autoFocus
        />
      </label>

      <label>
        Description <span className="optional">(optional)</span>
        <textarea
          name="description"
          value={form.description}
          onChange={update}
          maxLength={1000}
          rows={3}
          placeholder="Add a few details..."
        />
      </label>

      <label>
        Due date <span className="optional">(optional)</span>
        <input
          name="dueDate"
          type="date"
          value={form.dueDate}
          onChange={update}
        />
      </label>

      <div className="form-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={onCancel}
        >
          Cancel
        </button>

        <button
          className="primary-button"
          disabled={busy}
        >
          {busy
            ? "Saving..."
            : initialTask
              ? "Save changes"
              : "Add task"}
        </button>
      </div>
    </form>
  );
}

// Main task dashboard
function Dashboard() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [modalTask, setModalTask] = useState(undefined);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/tasks", { token });
      setTasks(data.tasks || []);
    } catch (err) {
      setError(err.message);

      if (
        err.message.toLowerCase().includes("token") ||
        err.message.toLowerCase().includes("authentication")
      ) {
        logout();
        navigate("/login", { replace: true });
      }
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const counts = useMemo(() => ({
    all: tasks.length,
    active: tasks.filter(task => !task.isCompleted).length,
    completed: tasks.filter(task => task.isCompleted).length
  }), [tasks]);

  const visibleTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchesFilter =
        filter === "all" ||
        (filter === "active" && !task.isCompleted) ||
        (filter === "completed" && task.isCompleted);

      const term = search.trim().toLowerCase();

      const matchesSearch =
        !term ||
        task.title.toLowerCase().includes(term) ||
        (task.description || "").toLowerCase().includes(term);

      return matchesFilter && matchesSearch;
    });
  }, [tasks, filter, search]);

  // Create or update task
  async function saveTask(payload) {
    setSaving(true);
    setError("");

    try {
      if (modalTask) {
        const data = await apiRequest(
          `/tasks/${modalTask._id}`,
          {
            token,
            method: "PATCH",
            body: payload
          }
        );

        setTasks(current =>
          current.map(task =>
            task._id === modalTask._id ? data.task : task
          )
        );

        setNotice("Task updated successfully.");
      } else {
        const data = await apiRequest("/tasks", {
          token,
          method: "POST",
          body: payload
        });

        setTasks(current => [data.task, ...current]);
        setNotice("Task added successfully.");
      }

      setModalTask(undefined);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // Mark task completed or active
  async function toggleTask(task) {
    try {
      const data = await apiRequest(
        `/tasks/${task._id}`,
        {
          token,
          method: "PATCH",
          body: {
            isCompleted: !task.isCompleted
          }
        }
      );

      setTasks(current =>
        current.map(item =>
          item._id === task._id ? data.task : item
        )
      );
    } catch (err) {
      setError(err.message);
    }
  }

  // Delete task
  async function deleteTask(taskId) {
    if (!window.confirm("Are you sure you want to delete this task?")) {
      return;
    }

    try {
      await apiRequest(`/tasks/${taskId}`, {
        token,
        method: "DELETE"
      });

      setTasks(current =>
        current.filter(task => task._id !== taskId)
      );

      setNotice("Task deleted.");
    } catch (err) {
      setError(err.message);
    }
  }

  function signOut() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="dashboard-shell">
      <header className="topbar">
        <Link to="/dashboard" className="brand">
          TaskFlow<span>.</span>
        </Link>

        <div className="topbar-right">
          <div className="avatar">
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </div>

          <span className="user-name">{user?.name}</span>

          <button className="text-button" onClick={signOut}>
            Sign out
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        <section className="welcome-row">
          <div>
            <p className="eyebrow">YOUR WORKSPACE</p>

            <h1>
              Good to see you, {user?.name?.split(" ")[0] || "there"}.
            </h1>

            <p className="muted">
              A clear plan makes a better day.
              What will you accomplish?
            </p>
          </div>

          <button
            className="primary-button add-button"
            onClick={() => setModalTask(null)}
          >
            ＋ New task
          </button>
        </section>

        <section className="stat-grid">
          <div className="stat-card">
            <span className="stat-icon purple">▦</span>
            <div>
              <p>Total tasks</p>
              <strong>{counts.all}</strong>
            </div>
          </div>

          <div className="stat-card">
            <span className="stat-icon orange">◷</span>
            <div>
              <p>In progress</p>
              <strong>{counts.active}</strong>
            </div>
          </div>

          <div className="stat-card">
            <span className="stat-icon green">✓</span>
            <div>
              <p>Completed</p>
              <strong>{counts.completed}</strong>
            </div>
          </div>
        </section>

        <section className="tasks-panel">
          <div className="panel-heading">
            <div>
              <h2>Your tasks</h2>
              <p className="muted">
                Manage your daily priorities.
              </p>
            </div>

            <input
              className="search-input"
              aria-label="Search tasks"
              placeholder="Search tasks..."
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          </div>

          <div className="filter-row">
            {["all", "active", "completed"].map(value => (
              <button
                key={value}
                className={`filter-button ${
                  filter === value ? "selected" : ""
                }`}
                onClick={() => setFilter(value)}
              >
                {value[0].toUpperCase() + value.slice(1)}
                <span>{counts[value]}</span>
              </button>
            ))}

            <button
              className="refresh-button"
              onClick={loadTasks}
              disabled={loading}
            >
              ↻ Refresh
            </button>
          </div>

          {notice && (
            <p className="success-message" role="status">
              {notice}
            </p>
          )}

          {error && (
            <div className="error-banner" role="alert">
              {error}
              <button onClick={() => setError("")}>×</button>
            </div>
          )}

          {loading ? (
            <div className="skeleton-list">
              {[1, 2, 3].map(item => (
                <div className="skeleton" key={item}>
                  <span></span>
                  <div>
                    <i></i>
                    <i></i>
                  </div>
                </div>
              ))}
            </div>
          ) : visibleTasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">✓</div>

              <h3>
                {search || filter !== "all"
                  ? "No matching tasks"
                  : "Nothing on your list yet"}
              </h3>

              <p>
                {search || filter !== "all"
                  ? "Try another search or filter."
                  : "Add your first task and make today count."}
              </p>

              {!search && filter === "all" && (
                <button
                  className="primary-button"
                  onClick={() => setModalTask(null)}
                >
                  Create your first task
                </button>
              )}
            </div>
          ) : (
            <div className="task-list">
              {visibleTasks.map(task => (
                <article
                  className={`task-item ${
                    task.isCompleted ? "is-completed" : ""
                  }`}
                  key={task._id}
                >
                  <button
                    className={`task-check ${
                      task.isCompleted ? "checked" : ""
                    }`}
                    aria-label={
                      task.isCompleted
                        ? "Mark as active"
                        : "Mark as completed"
                    }
                    onClick={() => toggleTask(task)}
                  >
                    {task.isCompleted ? "✓" : ""}
                  </button>

                  <div className="task-details">
                    <h3>{task.title}</h3>

                    {task.description && (
                      <p>{task.description}</p>
                    )}

                    <div className="task-meta">
                      <span
                        className={`status-pill ${
                          task.isCompleted ? "done" : "pending"
                        }`}
                      >
                        {task.isCompleted
                          ? "Completed"
                          : "In progress"}
                      </span>

                      {task.dueDate && (
                        <span>
                          Due{" "}
                          {new Date(task.dueDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="task-actions">
                    <button onClick={() => setModalTask(task)}>
                      Edit
                    </button>

                    <button
                      className="delete-action"
                      onClick={() => deleteTask(task._id)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="footer-note">
          Small steps. Consistent progress.
        </footer>
      </main>

      {modalTask !== undefined && (
        <div
          className="modal-backdrop"
          onMouseDown={event => {
            if (
              event.target === event.currentTarget &&
              !saving
            ) {
              setModalTask(undefined);
            }
          }}
        >
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="modal-heading">
              <div>
                <p className="eyebrow">
                  {modalTask ? "UPDATE TASK" : "NEW PRIORITY"}
                </p>

                <h2 id="modal-title">
                  {modalTask ? "Edit task" : "Create a task"}
                </h2>
              </div>

              <button
                className="close-button"
                onClick={() => setModalTask(undefined)}
                aria-label="Close"
                disabled={saving}
              >
                ×
              </button>
            </div>

            <TaskForm
              initialTask={modalTask}
              onSave={saveTask}
              onCancel={() => setModalTask(undefined)}
              busy={saving}
            />
          </section>
        </div>
      )}
    </div>
  );
}

// Application routes
export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to="/dashboard" replace />}
      />

      <Route
        path="/login"
        element={<AuthPage mode="login" />}
      />

      <Route
        path="/signup"
        element={<AuthPage mode="signup" />}
      />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />
    </Routes>
  );
}
