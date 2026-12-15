<script lang="ts" module>
  import type { Lang } from "#lib/i18n/index.ts";

  /** The website, where a forgotten password is reset. */
  const SITE = "https://snooklegend.app";

  /** The website's page for a forgotten password, in the portal's language. */
  const forgotPasswordHref = (lang: Lang) =>
    SITE + (lang === "pt-BR" ? "/pt/redefinir-senha/" : lang === "es" ? "/es/restablecer-contrasena/" : "/reset-password/");

  interface FirstStep {
    step?: "code" | "setup";
    ticket: string;
    secret?: string;
    uri?: string;
    token?: string;
  }

  interface Signed {
    token: string;
    device?: string;
    device_id?: string;
    recovery_codes?: string[];
    codes_left?: number;
    user?: { username?: string };
  }

  type Step =
    | { kind: "password" }
    | { kind: "code"; ticket: string }
    | { kind: "setup"; ticket: string; secret: string; uri: string }
    | { kind: "codes"; signed: Signed; username: string }
    | { kind: "few-left"; signed: Signed };
</script>

<script lang="ts">
  import { ArrowLeft, ArrowRight, Eye, EyeOff, Globe, KeyRound, Lock, ShieldCheck, Smartphone, TriangleAlert } from "@lucide/svelte";
  import { tick } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { api, ApiError } from "#lib/api.ts";
  import CodeField from "#lib/components/security/CodeField.svelte";
  import RecoveryCodes from "#lib/components/security/RecoveryCodes.svelte";
  import SetupSteps from "#lib/components/security/SetupSteps.svelte";
  import Steps from "#lib/components/security/Steps.svelte";
  import BrandMark from "#lib/components/shell/BrandMark.svelte";
  import { LANGS } from "#lib/i18n/index.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { safeNext } from "#lib/nav.ts";
  import { installedApp, session } from "#lib/session.svelte.ts";
  import "#lib/styles/security.css";
  import Spinner from "#lib/ui/Spinner.svelte";

  const { t, tn, setLang } = locale;
  let step = $state<Step>({ kind: "password" });
  let username = $state("");
  let password = $state("");
  let code = $state("");
  // The installed app keeps itself signed in unless told otherwise.
  let remember = $state(installedApp());
  let saved = $state(false);
  let show = $state(false);
  let error = $state<string | null>(null);
  let sending = $state(false);
  let userEl: HTMLInputElement | null = $state(null);
  let passEl: HTMLInputElement | null = $state(null);
  let codeEl: HTMLInputElement | null = $state(null);

  // Already signed in (another tab of this session): straight in.
  $effect(() => {
    if (session.token) void goto(safeNext(page.url.searchParams.get("next"), location.origin), { replace: true });
  });
  $effect(() => {
    if (step.kind === "password") userEl?.focus();
    else if (step.kind === "code" || step.kind === "setup") codeEl?.focus();
  });
  $effect(() => {
    document.title = t("Sign in") + " · Snook Legend · " + t("Staff");
  });

  /** Signed in: the session, and the device kept when asked. */
  function finish(s: Signed) {
    password = "";
    code = "";
    if (s.device && s.device_id) session.keepDevice({ token: s.device, id: s.device_id });
    else session.forgetDevice();
    session.signedIn(s.token);
  }

  async function submitPassword(e: SubmitEvent) {
    e.preventDefault();
    error = null;
    if (!username.trim() || !password) {
      error = t("Enter your username and password.");
      (username.trim() ? passEl : userEl)?.focus();
      return;
    }
    sending = true;
    try {
      const d = await api<FirstStep>("/login", { method: "POST", body: { username: username.trim(), password, remember } });
      code = "";
      // A game server from before two-step verification (0.12.2 and older)
      // signs in on the password alone: this portal still works with it.
      if (d.token && !d.step) finish({ token: d.token });
      else if (d.step === "setup" && d.secret && d.uri) step = { kind: "setup", ticket: d.ticket, secret: d.secret, uri: d.uri };
      else step = { kind: "code", ticket: d.ticket };
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
      passEl?.select();
    } finally {
      sending = false;
    }
  }

  async function submitCode(e: SubmitEvent) {
    e.preventDefault();
    if (step.kind !== "code" && step.kind !== "setup") return;
    error = null;
    if (!code.trim()) {
      error = t("Type the code the app shows.");
      codeEl?.focus();
      return;
    }
    sending = true;
    try {
      const d = await api<Signed>("/login/code", { method: "POST", body: { ticket: step.ticket, code: code.trim() } });
      if (d.recovery_codes?.length) step = { kind: "codes", signed: d, username: d.user?.username || username.trim() };
      else if (typeof d.codes_left === "number" && d.codes_left <= 3) step = { kind: "few-left", signed: d };
      else finish(d);
    } catch (err) {
      // The sign-in took too long, its wrong codes ran out, or the account
      // lost its access: the password again.
      const wrongCode = err instanceof ApiError && err.message === t("Wrong code. Try the app's newest one.");
      if (err instanceof ApiError && (err.status === 403 || (err.status === 401 && !wrongCode))) {
        step = { kind: "password" };
        password = "";
      }
      error = err instanceof Error ? err.message : String(err);
      code = "";
      codeEl?.focus();
    } finally {
      sending = false;
    }
  }

  async function back() {
    step = { kind: "password" };
    error = null;
    code = "";
    password = "";
    await tick();
    passEl?.focus();
  }

  const shown = $derived(error || (step.kind === "password" ? session.notice : null));
  const sessionNote = $derived(remember ? t("Signed in here until 30 days without use.") : t("Sessions end after 8 hours."));
</script>

{#snippet alert()}
  {#if shown}
    <div class={["alert", error ? "danger" : "warning"]} role="alert">
      <TriangleAlert class="icon" aria-hidden="true" />
      <div>{shown}</div>
    </div>
  {/if}
{/snippet}

<div class="login adm-login">
  <div class="adm-login-wrap">
    <main class={["login-card adm-login-card", step.kind === "setup" && "wide"]}>
      <div class="adm-login-brand">
        <BrandMark />
        <div>
          <h1>Snook Legend</h1>
          <p>{t("Staff portal")}</p>
        </div>
      </div>

      {#if step.kind === "password"}
        <form class="adm-login-step" novalidate onsubmit={submitPassword}>
          <div class="adm-login-head">
            <h2>{t("Sign in")}</h2>
            <p>{t("Sign in with your game account. Only moderators and administrators have access.")}</p>
          </div>
          {@render alert()}
          <div class="field">
            <label class="label" for="login-user">{t("Username")}</label>
            <input bind:this={userEl} bind:value={username} id="login-user" class="input" autocomplete="username" autocapitalize="off" required spellcheck={false} />
          </div>
          <div class="field">
            <div class="adm-login-label">
              <label class="label" for="login-pass">{t("Password")}</label>
              <a href={forgotPasswordHref(locale.lang)}>{t("Forgot your password?")}</a>
            </div>
            <div class="pass-wrap">
              <input bind:this={passEl} bind:value={password} id="login-pass" class="input" type={show ? "text" : "password"} autocomplete="current-password" required />
              <button type="button" class="btn ghost icon-only" aria-label={show ? t("Hide password") : t("Show password")}
                title={show ? t("Hide password") : t("Show password")} onclick={() => (show = !show)}>
                {#if show}<EyeOff class="icon" aria-hidden="true" />{:else}<Eye class="icon" aria-hidden="true" />{/if}
              </button>
            </div>
          </div>
          <div class="adm-login-keep">
            <label class="check">
              <input type="checkbox" bind:checked={remember} aria-describedby="login-keep-note" />
              {t("Keep me signed in on this device")}
            </label>
            <span id="login-keep-note" class="hint"><Lock class="icon" aria-hidden="true" />{sessionNote}</span>
          </div>
          <button class="btn primary lg adm-login-submit" type="submit" disabled={sending}>
            {#if sending}<Spinner />{t("Signing in…")}{:else}{t("Continue")}<ArrowRight class="icon" aria-hidden="true" />{/if}
          </button>
        </form>
      {:else if step.kind === "code" || step.kind === "setup"}
        {@const setup = step.kind === "setup"}
        <form class="adm-login-step" novalidate onsubmit={submitCode}>
          <div class="adm-login-top">
            <button type="button" class="btn ghost sm adm-login-back" onclick={back}><ArrowLeft class="icon" aria-hidden="true" />{t("Back")}</button>
            <Steps items={setup ? [t("Password"), t("Authenticator app"), t("Recovery codes")] : [t("Password"), t("Code from the app")]} at={1} />
          </div>
          <div class="adm-login-head with-icon">
            <span class="adm-login-icon" aria-hidden="true">{#if setup}<ShieldCheck class="icon" />{:else}<Smartphone class="icon" />{/if}</span>
            <div>
              <h2>{setup ? t("Set up two-step verification") : t("Two-step verification")}</h2>
              <p>
                {setup
                  ? t("Moderators and administrators sign in with a code from an authenticator app too. It takes a minute, once.")
                  : t("Open your authenticator app and type the code it shows for Snook Legend.")}
              </p>
            </div>
          </div>
          {#if step.kind === "setup"}<SetupSteps secret={step.secret} uri={step.uri} />{/if}
          {@render alert()}
          <CodeField id="login-code" bind:value={code} recovery={!setup} bind:ref={codeEl} />
          <button class="btn primary lg adm-login-submit" type="submit" disabled={sending}>
            {#if sending}<Spinner />{t("Checking…")}{:else}{setup ? t("Turn on and sign in") : t("Sign in")}{/if}
          </button>
        </form>
      {:else if step.kind === "codes"}
        {@const signed = step.signed}
        <div class="adm-login-step">
          <div class="adm-login-top"><Steps items={[t("Password"), t("Authenticator app"), t("Recovery codes")]} at={2} /></div>
          <div class="adm-login-head with-icon">
            <span class="adm-login-icon success" aria-hidden="true"><ShieldCheck class="icon" /></span>
            <div>
              <h2>{t("Two-step verification is on")}</h2>
              <p>{t("Keep these recovery codes somewhere safe (a password manager, a printed page). If you lose your phone, each one signs you in once. They are not shown again.")}</p>
            </div>
          </div>
          <RecoveryCodes codes={signed.recovery_codes || []} username={step.username} />
          <label class="check adm-login-saved">
            <input type="checkbox" bind:checked={saved} />
            {t("I saved my recovery codes")}
          </label>
          <button class="btn primary lg adm-login-submit" type="button" disabled={!saved} onclick={() => finish(signed)}>
            {t("Continue to the portal")}<ArrowRight class="icon" aria-hidden="true" />
          </button>
        </div>
      {:else}
        {@const signed = step.signed}
        {@const left = signed.codes_left ?? 0}
        <div class="adm-login-step">
          <div class="adm-login-head with-icon">
            <span class={["adm-login-icon", left === 0 ? "danger" : "warning"]} aria-hidden="true"><KeyRound class="icon" /></span>
            <div>
              <h2>{t("Recovery codes")}</h2>
              <p role="alert">
                {left === 0
                  ? t("That was your last recovery code. Make new ones now, in your account's page.")
                  : tn(left, "You have {n} recovery code left. Make new ones in your account's page.", "You have {n} recovery codes left. Make new ones in your account's page.")}
              </p>
            </div>
          </div>
          <button class="btn primary lg adm-login-submit" type="button" onclick={() => finish(signed)}>
            {t("Continue to the portal")}<ArrowRight class="icon" aria-hidden="true" />
          </button>
        </div>
      {/if}
    </main>
    <footer class="adm-login-foot">
      <span class="adm-login-lang">
        <Globe class="icon" aria-hidden="true" />
        <select class="select" aria-label={t("Language")} value={locale.lang} onchange={(e) => setLang(e.currentTarget.value as Lang)}>
          {#each LANGS as [c, n] (c)}<option value={c}>{n}</option>{/each}
        </select>
      </span>
    </footer>
  </div>
</div>
