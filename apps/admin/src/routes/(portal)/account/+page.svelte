<script lang="ts">
  import { KeyRound, LogOut, Monitor, ShieldAlert, ShieldCheck, Smartphone } from "@lucide/svelte";
  import { api, seg, signOutHere } from "#lib/api.ts";
  import CodeField from "#lib/components/security/CodeField.svelte";
  import NewCodesDialog from "#lib/components/security/NewCodesDialog.svelte";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import "#lib/styles/security.css";
  import { attempt } from "#lib/toasts.svelte.ts";
  import Avatar from "#lib/ui/Avatar.svelte";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import FormDialog, { type FieldValue } from "#lib/ui/FormDialog.svelte";
  import Loaded from "#lib/ui/Loaded.svelte";
  import Meter from "#lib/ui/Meter.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";
  import { roleLabel } from "#lib/words.ts";

  /** The staff member's own account: two-step verification, recovery codes
   * and the devices kept signed in. */
  interface DeviceRow {
    id: string;
    label: string;
    created_at: number;
    last_used_at: number;
    expires_at: number;
  }

  interface Security {
    two_step_at: number | null;
    recovery_codes_left: number;
    devices: DeviceRow[];
    device_days: number;
  }

  /** Recovery codes made at a time. */
  const CODES = 10;

  const { t, tf, fmtDate, fmtDateOnly, fmtNum } = locale;
  const q = apiQuery<Security>(() => "/security");
  const here = session.device()?.id ?? null;
  const username = $derived(session.me?.username ?? "");

  function newCodes() {
    dialogs.open(FormDialog, {
      title: t("New recovery codes"),
      text: t("The codes you have now stop working. Type a code from your authenticator app to make ten new ones."),
      icon: KeyRound,
      fields: [{ type: "custom", name: "code", render: codeField }],
      submit: t("Make new codes"),
      onSubmit: async (v) => {
        const d = await api<{ recovery_codes: string[] }>("/security/recovery-codes", { method: "POST", body: { code: String(v.code).trim() } });
        void q.refetch();
        dialogs.open(NewCodesDialog, { codes: d.recovery_codes, username });
      },
    });
  }

  async function signOutDevice(d: DeviceRow) {
    const ok = await dialogs.confirm({
      title: t("Sign this device out?"),
      text: d.id === here ? t("This device asks for your password and a code again.") : t("That device asks for the password and a code again."),
      confirm: t("Sign out"),
      tone: "danger",
      icon: LogOut,
    });
    if (!ok) return;
    if (d.id === here) {
      await signOutHere();
      return;
    }
    if (await attempt(() => api("/security/devices/" + seg(d.id), { method: "DELETE" }), t("Device signed out."))) void q.refetch();
  }

  async function everywhere() {
    const ok = await dialogs.confirm({
      title: t("Sign out everywhere?"),
      text: t("Every session and device of yours in the portal ends, this one too. The game stays signed in."),
      confirm: t("Sign out everywhere"),
      tone: "danger",
      icon: LogOut,
    });
    if (!ok) return;
    if (await attempt(() => api("/security/sign-out-everywhere", { method: "POST" }))) {
      session.forgetDevice();
      session.end(t("You signed out everywhere."));
    }
  }

  /** This device first, then the latest used. */
  const sorted = (list: DeviceRow[]) => [...list].sort((a, b) => Number(b.id === here) - Number(a.id === here) || b.last_used_at - a.last_used_at);
</script>

{#snippet codeField(value: FieldValue, set: (v: FieldValue) => void)}
  <CodeField id="new-codes-code" bind:value={() => String(value), (x) => set(x)} />
{/snippet}

<div class="adm-account">
  <div class="page-head">
    <div class="adm-acc-head">
      <Avatar name={username} size="lg" code={session.me?.avatar} />
      <div>
        <h1>{t("Your account")}</h1>
        <div class="sub">{username} · {roleLabel(session.me?.role)}</div>
      </div>
    </div>
  </div>
  <Loaded queries={[q]}>
    {#snippet children([s])}
      {@const on = !!s.two_step_at}
      {@const left = s.recovery_codes_left}
      {@const codesTone = left === 0 ? "danger" : left <= 3 ? "warning" : "success"}
      <div class="stack">
        <Card>
          <CardHead title={t("Two-step verification")} icon={ShieldCheck}
            sub={t("Required for moderators and administrators: your password and a code from an authenticator app.")} />
          <div class="adm-acc-rows">
            <div class="adm-acc-row">
              <span class={["adm-acc-tile", on ? "success" : "warning"]} aria-hidden="true">
                {#if on}<ShieldCheck class="icon" />{:else}<ShieldAlert class="icon" />{/if}
              </span>
              <div class="adm-acc-main">
                <b class="row">
                  {t("Authenticator app")}
                  {#if on}<Badge kind="success dot">{t("On")}</Badge>{:else}<Badge kind="warning dot">{t("Off")}</Badge>{/if}
                </b>
                <span>{on ? tf("Since {date}", { date: fmtDate(s.two_step_at) }) : t("You are asked to set it up the next time you sign in.")}</span>
              </div>
            </div>
            <div class="adm-acc-row">
              <span class={["adm-acc-tile", on && codesTone]} aria-hidden="true"><KeyRound class="icon" /></span>
              <div class="adm-acc-main">
                <b>{t("Recovery codes")}</b>
                <span>
                  {!on
                    ? t("Made when two-step verification is set up.")
                    : left === 0
                      ? t("None left: make new ones now.")
                      : tf("{n} of {all} left · each works once", { n: fmtNum(left), all: fmtNum(CODES) })}
                </span>
                {#if on}<Meter value={left} max={CODES} tone={codesTone} label={t("Recovery codes")} />{/if}
              </div>
              <Btn label={t("Make new codes")} icon={KeyRound} kind={on && left <= 3 ? "primary" : ""} disabled={!on} onclick={newCodes} />
            </div>
          </div>
          <div class="card-foot adm-acc-foot">
            <span>{t("Lost your phone and your codes? An administrator can turn your two-step verification off; you set it up again when you sign in.")}</span>
          </div>
        </Card>

        <Card>
          <CardHead title={t("Devices kept signed in")} icon={Monitor}
            sub={tf("They stay signed in until {n} days without use. Choose “Keep me signed in on this device” when you sign in.", { n: s.device_days })} />
          {#if s.devices.length === 0}
            <Empty icon={Smartphone} title={t("No device kept signed in")} text={t("This tab signs out after 8 hours.")} compact />
          {:else}
            <ul class="adm-devices">
              {#each sorted(s.devices) as d (d.id)}
                {@const Icon = /Android|iPhone|iPad/.test(d.label) ? Smartphone : Monitor}
                <li class={["adm-device", d.id === here && "here"]}>
                  <span class="adm-acc-tile" aria-hidden="true"><Icon class="icon" /></span>
                  <div class="adm-acc-main">
                    <b class="row">
                      <span class="adm-device-name">{d.label}</span>
                      {#if d.id === here}<Badge kind="accent">{t("This device")}</Badge>{/if}
                    </b>
                    <span class="adm-device-meta">
                      <span>{t("Last used")} <TimeAgo at={d.last_used_at} /></span>
                      <span>{tf("signed in {date}", { date: fmtDate(d.created_at) })}</span>
                      {#if d.expires_at}<span>{tf("kept until {date}", { date: fmtDateOnly(d.expires_at) })}</span>{/if}
                    </span>
                  </div>
                  <Btn label={t("Sign out")} icon={LogOut} kind="sm ghost" onclick={() => void signOutDevice(d)} />
                </li>
              {/each}
            </ul>
          {/if}
        </Card>

        <Card class="adm-danger">
          <div class="adm-acc-row">
            <span class="adm-acc-tile danger" aria-hidden="true"><LogOut class="icon" /></span>
            <div class="adm-acc-main">
              <b>{t("Sign out everywhere")}</b>
              <span>{t("Lost a device, or signed in somewhere you shouldn't have? End every session of yours in the portal.")}</span>
            </div>
            <Btn label={t("Sign out everywhere")} icon={LogOut} kind="danger-soft" onclick={() => void everywhere()} />
          </div>
        </Card>
      </div>
    {/snippet}
  </Loaded>
</div>
