"use client";

import { KeyRound, LogOut, Monitor, ShieldAlert, ShieldCheck, Smartphone } from "lucide-react";
import { useDialogs } from "@/admin/components/providers/dialogs";
import { useLocale } from "@/admin/components/providers/locale";
import { useToasts } from "@/admin/components/providers/toasts";
import { CodeField, RecoveryCodes } from "@/admin/components/security/two-step";
import { Avatar, Badge, Btn, Card, CardHead, Empty, Meter, TimeAgo, useRoleLabel } from "@/admin/components/ui/bits";
import { FormDialog } from "@/admin/components/ui/form-dialog";
import { Loaded } from "@/admin/components/ui/loaded";
import { Modal } from "@/admin/components/ui/modal";
import { api, seg, signOutHere } from "@/admin/lib/api";
import { useApi, useMe } from "@/admin/lib/hooks";
import { session } from "@/admin/lib/session";
import "@/admin/styles/security.css";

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

/** The staff member's own account: two-step verification, recovery codes
 * and the devices kept signed in. */
export default function AccountPage() {
  const { t, tf, fmtDate, fmtDateOnly, fmtNum } = useLocale();
  const me = useMe();
  const roleLabel = useRoleLabel();
  const q = useApi<Security>("/security");
  const dialogs = useDialogs();
  const { attempt } = useToasts();
  const here = session.device()?.id || null;

  const newCodes = () =>
    dialogs.open((close) => (
      <FormDialog
        title={t("New recovery codes")}
        text={t("The codes you have now stop working. Type a code from your authenticator app to make ten new ones.")}
        icon={KeyRound}
        fields={[
          {
            type: "custom",
            name: "code",
            render: (v, set) => <CodeField id="new-codes-code" value={String(v)} onChange={(x) => set(x)} />,
          },
        ]}
        submit={t("Make new codes")}
        onSubmit={async (v) => {
          const d = await api<{ recovery_codes: string[] }>("/security/recovery-codes", { method: "POST", body: { code: String(v.code).trim() } });
          close();
          void q.refetch();
          dialogs.open((done) => (
            <Modal
              title={t("Your new recovery codes")}
              text={t("Keep them somewhere safe. Each one signs you in once if you lose your phone. They are not shown again.")}
              icon={ShieldCheck}
              tone="success"
              onClose={done}
              footer={<Btn label={t("Done")} kind="primary" onClick={done} />}
            >
              <RecoveryCodes codes={d.recovery_codes} username={me.username} />
            </Modal>
          ));
        }}
        onClose={close}
      />
    ));

  const signOutDevice = async (d: DeviceRow) => {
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
  };

  const everywhere = async () => {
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
  };

  return (
    <div className="adm-account">
      <div className="page-head">
        <div className="adm-acc-head">
          <Avatar name={me.username} size="lg" />
          <div>
            <h1>{t("Your account")}</h1>
            <div className="sub">{me.username} · {roleLabel(me.role)}</div>
          </div>
        </div>
      </div>
      <Loaded queries={[q]}>
        {(s) => {
          const on = !!s.two_step_at;
          const left = s.recovery_codes_left;
          const codesTone = left === 0 ? "danger" : left <= 3 ? "warning" : "success";
          return (
            <div className="stack">
              <Card>
                <CardHead title={t("Two-step verification")} icon={ShieldCheck}
                  sub={t("Required for moderators and administrators: your password and a code from an authenticator app.")} />
                <div className="adm-acc-rows">
                  <div className="adm-acc-row">
                    <span className={"adm-acc-tile " + (on ? "success" : "warning")} aria-hidden>
                      {on ? <ShieldCheck className="icon" /> : <ShieldAlert className="icon" />}
                    </span>
                    <div className="adm-acc-main">
                      <b className="row">
                        {t("Authenticator app")}
                        {on ? <Badge kind="success dot">{t("On")}</Badge> : <Badge kind="warning dot">{t("Off")}</Badge>}
                      </b>
                      <span>{on ? tf("Since {date}", { date: fmtDate(s.two_step_at) }) : t("You are asked to set it up the next time you sign in.")}</span>
                    </div>
                  </div>
                  <div className="adm-acc-row">
                    <span className={"adm-acc-tile " + (on ? codesTone : "")} aria-hidden><KeyRound className="icon" /></span>
                    <div className="adm-acc-main">
                      <b>{t("Recovery codes")}</b>
                      <span>
                        {!on
                          ? t("Made when two-step verification is set up.")
                          : left === 0
                            ? t("None left: make new ones now.")
                            : tf("{n} of {all} left · each works once", { n: fmtNum(left), all: fmtNum(CODES) })}
                      </span>
                      {on ? <Meter value={left} max={CODES} tone={codesTone} label={t("Recovery codes")} /> : null}
                    </div>
                    <Btn label={t("Make new codes")} icon={KeyRound} kind={on && left <= 3 ? "primary" : ""} disabled={!on} onClick={newCodes} />
                  </div>
                </div>
                <div className="card-foot adm-acc-foot">
                  <span>{t("Lost your phone and your codes? An administrator can turn your two-step verification off; you set it up again when you sign in.")}</span>
                </div>
              </Card>

              <Card>
                <CardHead title={t("Devices kept signed in")} icon={Monitor}
                  sub={tf("They stay signed in until {n} days without use. Choose “Keep me signed in on this device” when you sign in.", { n: s.device_days })}>
                  {s.devices.length ? <Badge>{fmtNum(s.devices.length)}</Badge> : null}
                </CardHead>
                {s.devices.length === 0 ? (
                  <Empty icon={Smartphone} title={t("No device kept signed in")} text={t("This tab signs out after 8 hours.")} compact />
                ) : (
                  <ul className="adm-devices">
                    {[...s.devices].sort((a, b) => Number(b.id === here) - Number(a.id === here) || b.last_used_at - a.last_used_at).map((d) => {
                      const phone = /Android|iPhone|iPad/.test(d.label);
                      const Icon = phone ? Smartphone : Monitor;
                      return (
                        <li key={d.id} className={"adm-device" + (d.id === here ? " here" : "")}>
                          <span className="adm-acc-tile" aria-hidden><Icon className="icon" /></span>
                          <div className="adm-acc-main">
                            <b className="row">
                              <span className="adm-device-name">{d.label}</span>
                              {d.id === here ? <Badge kind="accent">{t("This device")}</Badge> : null}
                            </b>
                            <span className="adm-device-meta">
                              <span>{t("Last used")} <TimeAgo at={d.last_used_at} /></span>
                              <span>{tf("signed in {date}", { date: fmtDate(d.created_at) })}</span>
                              {d.expires_at ? <span>{tf("kept until {date}", { date: fmtDateOnly(d.expires_at) })}</span> : null}
                            </span>
                          </div>
                          <Btn label={t("Sign out")} icon={LogOut} kind="sm ghost" onClick={() => void signOutDevice(d)} />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>

              <Card className="adm-danger">
                <div className="adm-acc-row">
                  <span className="adm-acc-tile danger" aria-hidden><LogOut className="icon" /></span>
                  <div className="adm-acc-main">
                    <b>{t("Sign out everywhere")}</b>
                    <span>{t("Lost a device, or signed in somewhere you shouldn't have? End every session of yours in the portal.")}</span>
                  </div>
                  <Btn label={t("Sign out everywhere")} icon={LogOut} kind="danger-soft" onClick={() => void everywhere()} />
                </div>
              </Card>
            </div>
          );
        }}
      </Loaded>
    </div>
  );
}
