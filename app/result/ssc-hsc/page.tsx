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
 * অফিসিয়াল শিক্ষা বোর্ডের নতুন রেজাল্ট পাতার মতো দেখতে রেজাল্ট
 * (educationboardresults.gov.bd/v2 ধরন) — সাদা পরিষ্কার পাতা,
 * Student Information Summary, Subject-wise Grade/Marks।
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

  const examHeading =
    exam === "ssc"
      ? `Result of SSC or Equivalent Examination - ${year}`
      : `Result of HSC or Equivalent Examination - ${year}`;

  const resultDisplay =
    resultVal && gpa
      ? `${resultVal.toUpperCase()}, GPA=[${gpa}]`
      : gpa
        ? `GPA=[${gpa}]`
        : resultVal;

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

  const isContinuous = (s: { code: string; subject: string }) =>
    s.code.trim() === "147" ||
    s.code.trim() === "156" ||
    /physical education|career education|continuous/i.test(s.subject);
  const mainSubjects = subjectRows.filter((s) => !isContinuous(s));
  const continuousSubjects = subjectRows.filter(isContinuous);

  const rowCls =
    "grid grid-cols-[150px_1fr] items-baseline gap-x-3 border-b border-[#d8ddd8] py-2.5 text-[15px] text-[#222] sm:grid-cols-[200px_1fr_200px_1fr]";
  const fullRowCls =
    "grid grid-cols-[150px_1fr] items-baseline gap-x-3 border-b border-[#d8ddd8] py-2.5 text-[15px] text-[#222] sm:grid-cols-[200px_1fr]";
  const labelCls2 = "font-medium text-[#333]";

  const pairRow = (l1: string, v1: string, l2: string, v2: string) =>
    v1 || v2 ? (
      <div className={rowCls}>
        <span className={labelCls2}>{l1}</span>
        <span className="break-words">{v1 || "—"}</span>
        <span className={labelCls2}>{l2}</span>
        <span className="break-words">{v2 || "—"}</span>
      </div>
    ) : null;

  const fullRow = (label: string, value: string) =>
    value ? (
      <div className={fullRowCls}>
        <span className={labelCls2}>{label}</span>
        <span className="break-words">{value}</span>
      </div>
    ) : null;

  const subjectTable = (rows: typeof subjectRows) => (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[440px] border-collapse text-[15px] text-[#222]">
        <thead>
          <tr className="border-b border-[#b9c2b9]">
            <th className="w-[22%] px-2 py-2.5 text-left font-bold">
              Subject Code
            </th>
            <th className="px-2 py-2.5 text-left font-bold">Subject Name</th>
            <th className="w-[18%] px-2 py-2.5 text-left font-bold">Grade</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s, i) => (
            <tr key={i} className="border-b border-[#e2e6e2]">
              <td className="px-2 py-2.5">{s.code || "—"}</td>
              <td className="px-2 py-2.5 uppercase">{s.subject || "—"}</td>
              <td className="px-2 py-2.5">{s.grade || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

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
            <tr className="border-b border-[#b9c2b9]">
              {cols.map((c) => (
                <th key={c} className="px-2 py-2.5 text-left font-bold">
                  {prettyKey(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-[#e2e6e2]">
                {cols.map((c) => (
                  <td key={c} className="px-2 py-2.5">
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

  return (
    <div id="result-print-area">
      <div
        className="rounded-[6px] border border-[#dde2dd] bg-white px-4 py-6 shadow-sm sm:px-10 sm:py-8"
        style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}
      >
        {/* হেডার */}
        <div className="relative text-center">
          <div
            aria-hidden="true"
            className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#2e9e4f] bg-[#eef7ee] text-[26px] sm:absolute sm:left-0 sm:top-0 sm:mb-0"
          >
            📚
          </div>
          <p className="text-[17px] font-bold leading-snug tracking-wide text-[#1a1a1a] sm:px-20 sm:text-[21px]">
            WEB BASED RESULT PUBLICATION SYSTEM FOR EDUCATION BOARD
          </p>
          <p className="mt-1.5 text-[13px] font-semibold tracking-wide text-[#444] sm:px-20 sm:text-[15px]">
            JSC/JDC/SSC/DAKHIL/HSC/ALIM AND EQUIVALENT EXAMINATION
          </p>
        </div>

        <h3 className="mt-8 text-center text-[19px] font-bold text-[#1a1a1a] sm:text-[22px]">
          {examHeading}
        </h3>

        {/* Student Information Summary */}
        <h4 className="mt-8 text-[17px] font-bold text-[#1a1a1a]">
          Student Information Summary
        </h4>
        <div className="mt-2 border-t border-[#d8ddd8]">
          {pairRow(
            "Roll No",
            roll,
            "Registration No",
            registration || "[NOT SHOWN]",
          )}
          {fullRow("Name of Student", name)}
          {fullRow("Father's Name", father)}
          {fullRow("Mother's Name", mother)}
          {pairRow("Board", board, "Session", session)}
          {(group || type || gender) && (
            <div className={rowCls}>
              <span className={labelCls2}>Group</span>
              <span className="break-words">{group || "—"}</span>
              <span className="break-words">
                {type ? `Type: ${type}` : ""}
              </span>
              <span className="break-words">
                {gender ? `Gender: ${gender}` : ""}
              </span>
            </div>
          )}
          {pairRow("Result", resultDisplay, "Date of Birth", dob)}
          {fullRow("Name of Institute", institute)}
        </div>

        {/* Subject-wise Grade/Marks */}
        {mainSubjects.length > 0 && (
          <>
            <div className="mt-8 h-[3px] bg-[#2e9e4f]" aria-hidden="true" />
            <h4 className="mt-5 text-center text-[18px] font-bold text-[#1a1a1a]">
              Subject-wise Grade/Marks
            </h4>
            <div className="mt-3">{subjectTable(mainSubjects)}</div>
          </>
        )}

        {continuousSubjects.length > 0 && (
          <>
            <h4 className="mt-8 text-center text-[18px] font-bold text-[#1a1a1a]">
              Subject-wise Grade/Marks for Continuous Assessment
            </h4>
            <div className="mt-3">{subjectTable(continuousSubjects)}</div>
            <div className="mt-6 h-[3px] bg-[#2e9e4f]" aria-hidden="true" />
          </>
        )}

        {extraInfo.length > 0 && (
          <div className="mt-6 border-t border-[#d8ddd8]">
            {extraInfo.map((f, i) => (
              <div key={i} className={fullRowCls}>
                <span className={`${labelCls2} capitalize`}>{f.label}</span>
                <span className="break-words">{f.value}</span>
              </div>
            ))}
          </div>
        )}

        {extraTables.map((t, i) => (
          <div key={i}>{renderExtraTable(t.title, t.rows)}</div>
        ))}

        {/* ফুটার */}
        <div className="mt-8 border-t border-[#d8ddd8] pt-4 text-center text-[13px] leading-relaxed text-[#555]">
          <a
            href="https://www.educationboardresults.gov.bd/v2/home"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#1e7a38] underline underline-offset-2"
          >
            www.educationboardresults.gov.bd
          </a>
          <p className="mt-1">
            ফলাফল শিক্ষা বোর্ডের অফিসিয়াল রেজাল্ট সিস্টেম থেকে নেওয়া
          </p>
        </div>
      </div>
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
