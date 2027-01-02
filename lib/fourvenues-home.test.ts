import { describe, expect, test } from "bun:test";
import { en } from "@/lib/i18n/en";
import { es } from "@/lib/i18n/es";
import {
  activityKey,
  channelEmptyKey,
  channelOperations,
  syncPhaseKey,
  syncState,
  type FourvenuesHome,
} from "./fourvenues-home";

const channel = (over: Partial<FourvenuesHome["channel"]> = {}): FourvenuesHome["channel"] => ({
  source: "PARYUP_CHANNEL",
  enabled: { tickets: false, lists: false, bookings: false },
  totals: null,
  hasActivity: false,
  ...over,
});

describe("Inicio de organización Fourvenues (web)", () => {
  test("sin operaciones hay estado vacío; con datos reales, no", () => {
    expect(channelEmptyKey(channel())).toBe("orgs.fvHome.emptyDisabled");
    expect(
      channelEmptyKey(channel({ enabled: { tickets: true, lists: false, bookings: false } })),
    ).toBe("orgs.fvHome.emptyEnabled");
    expect(
      channelEmptyKey(channel({ totals: { tickets: 1, lists: 0, bookings: 0 }, hasActivity: true })),
    ).toBeNull();
  });

  test("el estado vacío aclara que no son cifras globales del local", () => {
    expect(es["orgs.fvHome.emptyDisabled"]).toContain("no las cifras globales");
    expect(en["orgs.fvHome.emptyDisabled"]).toContain("not the venue's overall figures");
  });

  test("actividad: vinculación, evento sincronizado y no disponible", () => {
    expect(activityKey({ id: "1", type: "LINK_STATUS", at: "", label: "ACTIVE" }).key).toBe(
      "orgs.fvHome.act.ACTIVE",
    );
    expect(activityKey({ id: "1", type: "LINK_STATUS", at: "", label: "???" }).key).toBe(
      "orgs.fvHome.act.linkChanged",
    );
    expect(activityKey({ id: "2", type: "EVENT_SYNCED", at: "", label: "Noche" })).toEqual({
      key: "orgs.fvHome.act.eventSynced",
      params: { name: "Noche" },
    });
  });

  test("sincronización: pendiente, correcta, con avisos y fallida", () => {
    const now = Date.parse("2027-01-10T12:00:00Z");
    expect(syncState(null, null, now).key).toBe("orgs.fvHome.syncPending");
    expect(syncState("2027-01-10T11:55:00Z", "OK", now)).toEqual({ key: "orgs.fvHome.sync.min", params: { n: 5 } });
    expect(syncState("2027-01-10T09:00:00Z", "PARTIAL", now)).toEqual({ key: "orgs.fvHome.syncPartial.hours", params: { n: 3 } });
    expect(syncState("2027-01-05T12:00:00Z", "FORBIDDEN", now)).toEqual({ key: "orgs.fvHome.syncFailed.days", params: { n: 5 } });
    expect(syncState("2027-01-10T12:00:00Z", "OK", now).key).toBe("orgs.fvHome.sync.now");
  });

  test("todas las claves que genera existen en es y en", () => {
    const keys = new Set<string>();
    for (const s of ["OK", "PARTIAL", "FAILED"]) {
      for (const mins of [0, 5, 300, 5000]) {
        keys.add(syncState("2027-01-10T12:00:00Z", s, Date.parse("2027-01-10T12:00:00Z") + mins * 60_000).key);
      }
    }
    for (const label of ["PENDING_REVIEW", "REJECTED", "CANCELLED", "ACTIVE", "SUSPENDED", "REVOKED", "DISCONNECTED", "x"]) {
      keys.add(activityKey({ id: "", type: "LINK_STATUS", at: "", label }).key);
    }
    for (const detail of ["PENDING", "ACCEPTED", "REJECTED", "CANCELLED", "UNCONFIRMED", undefined]) {
      keys.add(activityKey({ id: "", type: "BOOKING_REQUEST", at: "", label: "x", detail }).key);
    }
    keys.add("orgs.fvHome.bookingBreakdown");
    for (const type of ["EVENT_SYNCED", "EVENT_UNAVAILABLE", "LIST_SIGNUP"] as const) {
      keys.add(activityKey({ id: "", type, at: "", label: "x" }).key);
    }
    keys.add("orgs.fvHome.syncPending");
    for (const key of keys) {
      expect(key in es).toBe(true);
      expect(key in en).toBe(true);
    }
  });

  test("fases de sincronización: claves existentes en es y en", () => {
    const sync = (phase: "PENDING" | "SYNCING" | "UPDATED" | "ERROR", withWarnings = false) => ({ phase, at: null, withWarnings });
    expect(syncPhaseKey(sync("PENDING"))).toBe("orgs.fvSync.pending");
    expect(syncPhaseKey(sync("SYNCING"))).toBe("orgs.fvSync.syncing");
    expect(syncPhaseKey(sync("UPDATED"))).toBe("orgs.fvSync.updated");
    expect(syncPhaseKey(sync("UPDATED", true))).toBe("orgs.fvSync.updatedWarn");
    expect(syncPhaseKey(sync("ERROR"))).toBe("orgs.fvSync.error");
    expect(syncPhaseKey(null)).toBeNull();
    for (const k of ["pending", "syncing", "updated", "updatedWarn", "error"]) {
      expect(`orgs.fvSync.${k}` in es).toBe(true);
      expect(`orgs.fvSync.${k}` in en).toBe(true);
    }
  });
});

test("las operaciones no incluyen la importación de eventos ni la vinculación", () => {
  const item = (type: FourvenuesHome["activity"][number]["type"]) => ({ id: type, type, at: "", label: "Fiesta" });
  const shown = channelOperations(
    (["EVENT_SYNCED", "LINK_STATUS", "TICKET_PURCHASE", "LIST_SIGNUP", "TICKET_REFUND"] as const).map(item),
  );
  expect(shown.map((i) => activityKey(i).key)).toEqual([
    "orgs.fvHome.act.ticket",
    "orgs.fvHome.act.listSignup",
    "orgs.fvHome.act.refund",
  ]);
});
