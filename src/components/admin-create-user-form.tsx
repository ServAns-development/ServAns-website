"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, RefreshCw, UserPlus } from "lucide-react";
import { generatePassword } from "@/lib/password";
import { CopyButton } from "./copy-button";

type CreatedAccount = {
  name: string;
  email: string;
  password: string;
  role: string;
  plan: string;
};

export function AdminCreateUserForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState("user");
  const [plan, setPlan] = useState("free");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<CreatedAccount | null>(null);

  function generate() {
    setPassword(generatePassword());
    setShowPassword(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setCreated(null);
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role, plan }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        user?: { email: string; role: string; plan: string };
      };
      if (!response.ok) {
        setError(data.error ?? "Could not create the account.");
        return;
      }
      setCreated({
        name: name.trim(),
        email: data.user?.email ?? email.trim().toLowerCase(),
        password,
        role: data.user?.role ?? role,
        plan: data.user?.plan ?? plan,
      });
      setName("");
      setEmail("");
      setPassword("");
      setShowPassword(false);
      setRole("user");
      setPlan("free");
      router.refresh();
    } catch {
      setError("Could not create the account.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card p-5">
      <form onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="new-user-name">
              Name
            </label>
            <input
              id="new-user-name"
              className="input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Alex"
              maxLength={60}
              required
            />
          </div>

          <div>
            <label className="label" htmlFor="new-user-email">
              Email
            </label>
            <input
              id="new-user-email"
              className="input"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="alex@example.com"
              autoComplete="off"
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className="label" htmlFor="new-user-password">
              Password
            </label>
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <input
                  id="new-user-password"
                  className="input pr-10"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={200}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded text-ink-400 hover:bg-white/5 hover:text-white"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <button type="button" onClick={generate} className="btn-secondary h-10 shrink-0 px-3 text-xs">
                <RefreshCw className="h-3.5 w-3.5" /> Generate
              </button>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="new-user-role">
              Role
            </label>
            <select
              id="new-user-role"
              className="input"
              value={role}
              onChange={(event) => setRole(event.target.value)}
            >
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div>
            <label className="label" htmlFor="new-user-plan">
              Plan
            </label>
            <select
              id="new-user-plan"
              className="input"
              value={plan}
              onChange={(event) => setPlan(event.target.value)}
            >
              <option value="free">Free — 3 servers</option>
              <option value="premium">Premium — unlimited</option>
            </select>
          </div>
        </div>

        {error && <p className="mt-3 text-xs text-red-300">{error}</p>}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-ink-500">
            Passwords are hashed on the server. Share the password with the account owner privately.
          </p>
          <button type="submit" className="btn-primary h-9 px-4 text-xs" disabled={saving}>
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserPlus className="h-3.5 w-3.5" />}
            {saving ? "Creating…" : "Create account"}
          </button>
        </div>
      </form>

      {created && (
        <div className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3.5">
          <p className="text-sm font-medium text-emerald-200">Account created</p>
          <dl className="mt-2 space-y-1 text-xs leading-5 text-emerald-100/80">
            <div className="flex flex-wrap gap-2">
              <dt className="w-16 shrink-0 text-emerald-200/60">Email</dt>
              <dd className="font-mono break-all">{created.email}</dd>
            </div>
            <div className="flex flex-wrap gap-2">
              <dt className="w-16 shrink-0 text-emerald-200/60">Password</dt>
              <dd className="font-mono break-all">{created.password}</dd>
            </div>
            <div className="flex flex-wrap gap-2">
              <dt className="w-16 shrink-0 text-emerald-200/60">Access</dt>
              <dd>
                {created.role === "admin" ? "Admin" : "User"} ·{" "}
                {created.plan === "premium" ? "Premium" : "Free"}
              </dd>
            </div>
          </dl>
          <div className="mt-3 flex flex-wrap gap-2">
            <CopyButton
              value={`ServAns account\nEmail: ${created.email}\nPassword: ${created.password}`}
              label="Copy credentials"
              className="btn-secondary h-7 px-2.5 text-[11px]"
            />
            <button
              type="button"
              onClick={() => setCreated(null)}
              className="btn-ghost h-7 px-2.5 text-[11px]"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
