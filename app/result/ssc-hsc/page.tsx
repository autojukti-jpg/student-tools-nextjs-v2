"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  EBR_API,
  RES_BAD_RESPONSE,
  RES_NET_ERR,
  btnGhostCls,
  btnPrimaryCls,
  digitsOnly,
  inputCls,
  isObj,
  labelCls,
  prettyKey,
  ErrorBox,
  LoadingBox,
  OfficialLink,
  PrintButton,
  PrintStyles,
  PrivacyNote,
} from "@/lib/result-shared";

/*
 * SSC / HSC রেজাল্ট — শিক্ষা বোর্ড। রোল + রেজিস্ট্রেশন নম্বর +
 * ছবির Captcha লাগে।
 * ফ্লো পুরনো ট্যাব-ওয়ালা পাতা থেকে হুবহু নেওয়া।
 */

type EbrExam = "ssc" | "hsc";
type EbrData = Record<string, unknown>;

const BOARDS: { value: string; label: string }[] = [
  { value: "dhaka", label: "ঢাকা" },
  { value: "barisal", label: "বরিশাল" },
  { value: "chittagong", label: "চট্টগ্রাম" },
  { value: "comilla", label: "কুমিল্লা" },
  { value: "dinajpur", label: "দিনাজপুর" },
  { value: "jessore", label: "যশোর" },
  { value: "rajshahi", label: "রাজশাহী" },
  { value: "sylhet", label: "সিলেট" },
  { value: "mymensingh", label: "ময়মনসিংহ" },
  { value: "madrasah", label: "মাদ্রাসা" },
  { value: "technical", label: "টেকনিক্যাল" },
];

const EBR_YEARS = ["2024", "2025", "2026"];

/*
 * অফিসিয়াল শিক্ষা বোর্ডের সবুজ মার্কশিটের মতো দেখতে রেজাল্ট
 * (educationboardresults.gov.bd ধরন) — গাঢ় সবুজ হেডার,
 * হালকা সবুজ টাইটেল ব্যান্ড, Grade Sheet টেবিল।
 * API যেসব field দেয় সেগুলোই বসে; field না থাকলে সারি দেখায় না,
 * কোনো তথ্য বানানো হয় না।
 */
function BoardResult({
  data,
  exam,
  year,
  boardValue,
}: {
  data: EbrData;
  exam: EbrExam;
  year: string;
  boardValue: string;
}) {
  const flat = new Map<string, string>();
  const usedKeys = new Set<string>();
  let mainRows: Record<string, unknown>[] | null = null;
  const extraTables: { title: string; rows: Record<string, unknown>[] }[] = [];

  const norm = (k: string) => k.toLowerCase().replace(/[^a-z0-9]/g, "");
  const collect = (obj: Record<string, unknown>) => {
    Object.keys(obj).forEach((k) => {
      const v = obj[k];
      if (v === null || v === undefined || v === "") return;
      if (Array.isArray(v)) {
        if (v.length && v.every((x) => isObj(x))) {
          if (!mainRows) mainRows = v as Record<string, unknown>[];
          else extraTables.push({ title: k, rows: v as Record<string, unknown>[] });
        } else if (v.length) {
          flat.set(norm(k), v.join(", "));
        }
        return;
      }
      if (isObj(v)) {
        collect(v);
        return;
      }
      if (!flat.has(norm(k))) flat.set(norm(k), String(v));
    });
  };
  collect(data);

  const pick = (...aliases: string[]): string => {
    for (const a of aliases) {
      const v = flat.get(a);
      if (v) {
        usedKeys.add(a);
        return v;
      }
    }
    return "";
  };

  const roll = pick("roll", "rollno", "rollnumber");
  const registration = pick(
    "registration",
    "registrationno",
    "registrationnumber",
    "regno",
    "regnumber",
    "reg",
  );
  const name = pick("studentname", "candidatename", "name");
  const father = pick("fathername", "fathersname", "father");
  const mother = pick("mothername", "mothersname", "mother");
  const board = pick("board", "boardname") || boardValue.toUpperCase();
  const session = pick("session", "academicsession", "sessionyear");
  const group = pick("group", "department", "section");
  const type = pick("studenttype", "type", "category");
  const gender = pick("gender", "sex");
  const resultVal = pick("result", "passstatus", "status");
  const gpa = pick("gpa", "totalgpa", "cgpa", "gradepointaverage");
  const dob = pick("dateofbirth", "dob", "birthdate");
  const institute = pick(
    "institute",
    "institutename",
    "institution",
    "school",
    "college",
    "schoolname",
    "collegename",
  );

  const titleBand =
    exam === "ssc"
      ? `SSC/Dakhil/Equivalent Result ${year}`
      : `HSC/Alim/Equivalent Result ${year}`;

  /* মার্কশিটের বাইরে API আর যা দিলে সেগুলোও হারাবে না — নিচে দেখাবে। */
  const extraInfo: { label: string; value: string }[] = [];
  flat.forEach((value, key) => {
    if (!usedKeys.has(key)) extraInfo.push({ label: prettyKey(key), value });
  });

  const subjectRows = (mainRows ?? [])
    .map((r) => {
      const m = new Map<string, string>();
      Object.keys(r).forEach((k) => {
        const v = r[k];
        if (v !== null && v !== undefined && typeof v !== "object")
          m.set(norm(k), String(v));
      });
      const get = (...aliases: string[]) => {
        for (const a of aliases) if (m.get(a)) return m.get(a) as string;
        return "";
      };
      return {
        code: get("code", "subjectcode", "subcode", "subjectid"),
        subject: get("subject", "subjectname", "name", "subname", "title"),
        grade: get("grade", "lettergrade", "gradepoint", "gp", "point"),
      };
    })
    .filter((s) => s.subject || s.code || s.grade);

  /* তথ্যের সারি — [লেবেল, মান, লেবেল, মান, মান bold কিনা] */
  const infoRows: [string, string, string, string, boolean][] = [];
  const addRow = (
    l1: string,
    v1: string,
    l2: string,
    v2: string,
    bold = false,
  ) => {
    if (v1 || v2) infoRows.push([l1, v1, l2, v2, bold]);
  };
  addRow("Roll No", roll, "Name", name);
  addRow("Board", board, "Father's Name", father);
  addRow("Group", group, "Mother's Name", mother);
  addRow("Type", type, "Date of Birth", dob);
  addRow("Result", resultVal.toUpperCase(), "Institute", institute, true);
  addRow("GPA", gpa, "", "", true);
  addRow("Registration No", registration, "Session", session);
  addRow("Gender", gender, "", "");

  const renderExtraTable = (title: string, rows: Record<string, unknown>[]) => {
    const cols: string[] = [];
    rows.forEach((r) => {
      Object.keys(r).forEach((k) => {
        if (cols.indexOf(k) < 0 && !isObj(r[k]) && !Array.isArray(r[k]))
          cols.push(k);
      });
    });
    if (!cols.length) return null;
    return (
      <div className="mt-6 overflow-x-auto">
        <h4 className="text-center text-[17px] font-bold capitalize text-[#222]">
          {prettyKey(title)}
        </h4>
        <table className="mt-2 w-full min-w-[440px] border-collapse text-[15px] text-[#222]">
          <thead>
            <tr className="bg-[#b7c9c2]">
              {cols.map((c) => (
                <th key={c} className="px-3 py-2 text-left font-bold">
                  {prettyKey(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className={i % 2 ? "bg-[#eef3ee]" : "bg-white"}>
                {cols.map((c) => (
                  <td key={c} className="px-3 py-2">
                    {r[c] === null || r[c] === undefined ? "" : String(r[c])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const currentYear = new Date().getFullYear();

  return (
    <div id="result-print-area">
      <div
        className="overflow-hidden rounded-[4px] border border-[#dde2dd] bg-white shadow-sm"
        style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}
      >
        {/* গাঢ় সবুজ হেডার */}
        <div className="flex items-center gap-4 bg-[#046a2a] px-4 py-5 sm:px-8">
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            className="h-16 w-16 shrink-0 sm:h-20 sm:w-20"
            role="img"
          >
            <circle cx="50" cy="50" r="48" fill="#046a2a" stroke="#ffffff" strokeWidth="2.5" />
            <circle cx="50" cy="50" r="41" fill="none" stroke="#f5c542" strokeWidth="1.6" />
            <circle cx="50" cy="50" r="34" fill="#e63946" />
            {/* বাংলাদেশের মানচিত্র (সরল আকৃতি) */}
            <polygon
              fill="#f5c542"
              stroke="#ffffff"
              strokeWidth="1.2"
              strokeLinejoin="round"
              points="34,24 42,19 50,22 58,18 66,21 71,27 68,33 74,38 72,46 76,54 71,62 73,74 68,82 63,74 58,70 52,73 46,69 39,71 34,64 29,58 31,50 26,43 30,35 28,29"
            />
            <circle cx="50" cy="10.5" r="2" fill="#f5c542" />
            <circle cx="50" cy="89.5" r="2" fill="#f5c542" />
            <circle cx="10.5" cy="50" r="2" fill="#f5c542" />
            <circle cx="89.5" cy="50" r="2" fill="#f5c542" />
          </svg>
          <div className="text-white">
            <p className="text-[18px] font-bold leading-snug sm:text-[22px]">
              Ministry of Education
            </p>
            <p className="mt-0.5 text-[16px] font-bold leading-snug sm:text-[20px]">
              Intermediate and Secondary Education Boards Bangladesh
            </p>
          </div>
        </div>

        <div className="px-4 py-5 sm:px-8 sm:py-6">
          {/* হালকা সবুজ টাইটেল ব্যান্ড */}
          <h3 className="bg-[#8fce7a] px-3 py-2 text-center text-[17px] font-bold text-[#123d1c] sm:text-[19px]">
            {titleBand}
          </h3>

          {/* শিক্ষার্থীর তথ্য */}
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-[15px] text-[#222]">
              <tbody>
                {infoRows.map(([l1, v1, l2, v2, bold], i) => (
                  <tr key={i} className={i % 2 ? "bg-[#eef3ee]" : "bg-[#f7f9f7]"}>
                    <td className="w-[16%] px-3 py-2">{l1}</td>
                    <td
                      className={`w-[34%] break-words px-3 py-2 ${bold && v1 ? "font-bold" : ""}`}
                    >
                      {v1 || "—"}
                    </td>
                    <td className="w-[18%] px-3 py-2">{l2}</td>
                    <td
                      className={`break-words px-3 py-2 ${bold && v2 ? "font-bold" : ""}`}
                    >
                      {v2}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Grade Sheet — সব বিষয় এক টেবিলে */}
          {subjectRows.length > 0 && (
            <>
              <h4 className="mt-7 text-center text-[20px] font-bold text-[#1a1a1a]">
                Grade Sheet
              </h4>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[440px] border-collapse text-[15px] text-[#222]">
                  <thead>
                    <tr className="bg-[#b7c9c2]">
                      <th className="w-[18%] px-3 py-2 text-left font-bold">
                        Code
                      </th>
                      <th className="px-3 py-2 text-left font-bold">Subject</th>
                      <th className="w-[18%] px-3 py-2 text-left font-bold">
                        Grade
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {subjectRows.map((s, i) => (
                      <tr key={i} className={i % 2 ? "bg-[#eef3ee]" : "bg-white"}>
                        <td className="px-3 py-2">{s.code || "—"}</td>
                        <td className="px-3 py-2 uppercase">
                          {s.subject || "—"}
                        </td>
                        <td className="px-3 py-2">{s.grade || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {extraInfo.length > 0 && (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[440px] border-collapse text-[15px] text-[#222]">
                <tbody>
                  {extraInfo.map((f, i) => (
                    <tr key={i} className={i % 2 ? "bg-[#eef3ee]" : "bg-white"}>
                      <td className="w-[30%] px-3 py-2 capitalize">{f.label}</td>
                      <td className="break-words px-3 py-2">{f.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {extraTables.map((t, i) => (
            <div key={i}>{renderExtraTable(t.title, t.rows)}</div>
          ))}

          {/* ফুটার ব্যান্ড */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-2 bg-[#eef3ee] px-4 py-3 text-[13px] text-[#444]">
            <span>
              ©2005-{currentYear} Ministry of Education, All rights reserved.
            </span>
            <a
              href="https://eboardresults.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#046a2a] underline underline-offset-2"
            >
              eboardresults.com
            </a>
          </div>
        </div>
      </div>
      <p className="mt-3 text-[14px] text-muted">
        ফলাফল শিক্ষা বোর্ডের অফিসিয়াল রেজাল্ট সিস্টেম থেকে নেওয়া
      </p>
    </div>
  );
}

function EbrForm() {
  const [exam, setExam] = useState<EbrExam>("ssc");
  const [board, setBoard] = useState("dhaka");
  const [year, setYear] = useState("2025");
  const [roll, setRoll] = useState("");
  const [reg, setReg] = useState("");
  const [captcha, setCaptcha] = useState("");
  const [session, setSession] = useState("");
  const [captchaImg, setCaptchaImg] = useState("");
  const [captchaState, setCaptchaState] = useState<"idle" | "loading" | "error">("idle");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [captchaHint, setCaptchaHint] = useState("");
  const [result, setResult] = useState<EbrData | null>(null);

  const loadCaptcha = useCallback(async (ex: EbrExam) => {
    setCaptchaState("loading");
    setCaptchaImg("");
    try {
      const res = await fetch(
        `${EBR_API}?action=captcha&exam=${encodeURIComponent(ex)}`,
      );
      const j: unknown = await res.json().catch(() => null);
      if (!isObj(j) || !j.success || !j.captchaImage) {
        setCaptchaState("error");
        return;
      }
      setSession(typeof j.session === "string" ? j.session : "");
      let src = String(j.captchaImage);
      if (!src.startsWith("data:")) src = `data:image/jpeg;base64,${src}`;
      setCaptchaImg(src);
      setCaptchaState("idle");
      setCaptcha("");
    } catch {
      setCaptchaState("error");
    }
  }, []);

  /* পরীক্ষা বদলালে নতুন Captcha আনো (পুরনো সাইটের মতো lazy-load)। */
  useEffect(() => {
    loadCaptcha(exam);
  }, [exam, loadCaptcha]);

  const check = async () => {
    const cleanRoll = digitsOnly(roll);
    const cleanReg = digitsOnly(reg);
    const cleanCaptcha = captcha.trim();
    if (!cleanRoll || !cleanReg || !cleanCaptcha) {
      setError("সব ঘর পূরণ করো — রোল, রেজিস্ট্রেশন নম্বর আর ছবির Captcha লেখাটা লিখতে হবে");
      setResult(null);
      return;
    }
    setLoading(true);
    setError("");
    setCaptchaHint("");
    setResult(null);
    try {
      const url =
        `${EBR_API}?action=result&exam=${encodeURIComponent(exam)}` +
        `&year=${encodeURIComponent(year)}` +
        `&board=${encodeURIComponent(board)}` +
        `&roll=${encodeURIComponent(cleanRoll)}` +
        `&reg=${encodeURIComponent(cleanReg)}` +
        `&captcha=${encodeURIComponent(cleanCaptcha)}` +
        `&session=${encodeURIComponent(session)}`;
      const res = await fetch(url);
      const j: unknown = await res.json().catch(() => null);
      if (!j || typeof j !== "object") {
        setError(RES_BAD_RESPONSE);
        return;
      }
      const obj = j as { success?: boolean; error?: string; data?: unknown };
      if (obj.success && isObj(obj.data)) {
        setResult(obj.data);
        return;
      }
      const err = obj.error
        ? String(obj.error)
        : "ফলাফল পাওয়া যায়নি — তথ্যগুলো মিলিয়ে আবার চেষ্টা করো";
      setError(err);
      if (/captcha/i.test(err)) {
        loadCaptcha(exam);
        setCaptchaHint(
          "Captcha মেলেনি — উপরে নতুন Captcha দেওয়া হলো, ছবির লেখাটা দেখে আবার লিখে চেষ্টা করো।",
        );
      }
    } catch {
      setError(RES_NET_ERR);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h3 className="text-[20px] font-bold text-navy">
        {exam === "ssc" ? "SSC Result" : "HSC Result"}
      </h3>
      <p className="mt-1 text-[15px] text-muted">
        বোর্ড, সাল, রোল আর রেজিস্ট্রেশন নম্বর দিয়ে তোমার {exam.toUpperCase()}{" "}
        রেজাল্ট দেখো
      </p>

      <div className="mt-5 flex gap-3" role="group" aria-label="পরীক্ষা বেছে নাও">
        {(["ssc", "hsc"] as EbrExam[]).map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => {
              setExam(e);
              setResult(null);
              setError("");
            }}
            className={`rounded-full px-5 py-2.5 text-[15px] font-bold ${
              exam === e
                ? "bg-navy text-white"
                : "border border-navy/20 bg-white/75 text-navy"
            }`}
          >
            {e.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={labelCls}>Board *</span>
          <select
            value={board}
            onChange={(e) => setBoard(e.target.value)}
            className={inputCls}
          >
            {BOARDS.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={labelCls}>Year / সাল *</span>
          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className={inputCls}
          >
            {EBR_YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={labelCls}>Roll Number *</span>
          <input
            type="text"
            value={roll}
            onChange={(e) => setRoll(e.target.value)}
            placeholder="তোমার রোল নম্বর লেখো"
            inputMode="numeric"
            autoComplete="off"
            className={inputCls}
          />
        </label>
        <label className="block">
          <span className={labelCls}>Registration Number *</span>
          <input
            type="text"
            value={reg}
            onChange={(e) => setReg(e.target.value)}
            placeholder="তোমার রেজিস্ট্রেশন নম্বর লেখো"
            inputMode="numeric"
            autoComplete="off"
            className={inputCls}
          />
        </label>
        <label className="block sm:col-span-2">
          <span className={labelCls}>Captcha *</span>
          <span className="flex flex-wrap items-center gap-3">
            <span className="flex min-h-[52px] min-w-[160px] items-center justify-center overflow-hidden rounded-xl border border-navy/20 bg-white/85">
              {captchaState === "loading" ? (
                <span className="px-3 text-sm text-muted">Captcha আসছে…</span>
              ) : captchaState === "error" ? (
                <span className="px-3 text-sm text-muted">
                  Captcha আনা যায়নি — &quot;নতুন&quot; চাপো
                </span>
              ) : captchaImg ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img alt="Captcha ছবি" src={captchaImg} className="max-h-[52px]" />
              ) : (
                <span className="px-3 text-sm text-muted">Captcha আসছে…</span>
              )}
            </span>
            <input
              type="text"
              value={captcha}
              onChange={(e) => setCaptcha(e.target.value)}
              placeholder="ছবির লেখাটা লেখো"
              autoComplete="off"
              className={`${inputCls} w-[220px] max-w-full`}
            />
            <button
              type="button"
              onClick={() => loadCaptcha(exam)}
              className={btnGhostCls}
            >
              ↻ নতুন
            </button>
          </span>
        </label>
      </div>

      <button
        type="button"
        onClick={check}
        disabled={loading}
        className={`${btnPrimaryCls} mt-5`}
      >
        {loading ? "Result আসছে…" : "View Result"}
      </button>
      {loading && <LoadingBox />}
      {!loading && error && (
        <>
          <ErrorBox msg={error} />
          {captchaHint && (
            <p className="mt-3 text-[15px] leading-relaxed text-muted">
              {captchaHint}
            </p>
          )}
        </>
      )}
      {!loading && result && (
        <>
          <div className="mt-6">
            <BoardResult data={result} exam={exam} year={year} boardValue={board} />
          </div>
          <PrintButton />
        </>
      )}
      {(!result || error) && (
        <OfficialLink
          href="https://eboardresults.com"
          label="শিক্ষা বোর্ডের অফিসিয়াল রেজাল্ট সাইটে দেখো"
        />
      )}
      <PrivacyNote />
    </div>
  );
}

export default function SscHscResultPage() {
  return (
    <div className="pb-10 pt-10">
      <PrintStyles />
      <Link href="/result" className="text-sm font-bold text-accent">
        ← সব রেজাল্ট
      </Link>
      <h1 className="mt-4 text-[clamp(30px,5vw,44px)] font-bold leading-tight">
        SSC / HSC রেজাল্ট
      </h1>
      <p className="mt-2 max-w-[640px] text-[17px] leading-[1.6] text-muted">
        শিক্ষা বোর্ডের SSC আর HSC রেজাল্ট — রোল নম্বর, রেজিস্ট্রেশন নম্বর
        আর ছবির Captcha লাগবে।
      </p>
      <div className="glass mt-8 rounded-[20px] p-6 sm:p-8">
        <EbrForm />
      </div>
    </div>
  );
}
