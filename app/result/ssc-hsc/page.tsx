"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { asset } from "@/lib/asset";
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
 * অফিসিয়াল বোর্ড অ্যাপের (app.eboardresults.com/v2 ধরন) রেজাল্ট পাতার
 * মতো দেখতে ডিসপ্লে — মাঝখানে টাইটেল, পাশে বাংলাদেশের লোগো,
 * সবুজ Student Information Summary বার, Subject-wise Grade/Marks টেবিল।
 * API যেসব field দেয় সেগুলোই বসে; field না থাকলে সারি দেখায় না,
 * কোনো তথ্য বানানো হয় না।
 */
function BoardResult({
  data,
  exam,
  year,
  boardValue,
  onSearchAgain,
}: {
  data: EbrData;
  exam: EbrExam;
  year: string;
  boardValue: string;
  onSearchAgain: () => void;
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

  const title =
    exam === "ssc"
      ? `Result of SSC or Equivalent Examination - ${year}`
      : `Result of HSC or Equivalent Examination - ${year}`;
  const resultText = gpa ? `GPA=[${gpa}]` : resultVal.toUpperCase();

  /* মার্কশিটের বাইরে API আর যা দিলে সেগুলোও হারাবে না — নিচে দেখাবে। */
  const extraInfo: { label: string; value: string }[] = [];
  flat.forEach((value, key) => {
    if (!usedKeys.has(key)) extraInfo.push({ label: prettyKey(key), value });
  });

  type SubjectRow = { code: string; subject: string; marks: string; grade: string };
  const parseSubjects = (rows: Record<string, unknown>[]): SubjectRow[] =>
    rows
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
          marks: get(
            "marks",
            "mark",
            "number",
            "totalmarks",
            "obtainedmarks",
            "marksobtained",
            "total",
          ),
          grade: get("grade", "lettergrade", "gradepoint", "gp", "point"),
        };
      })
      .filter((row) => row.subject || row.code || row.grade || row.marks);

  const isSubjectTable = (rows: Record<string, unknown>[]) =>
    rows.some((r) =>
      Object.keys(r).some((k) =>
        [
          "code",
          "subjectcode",
          "subject",
          "subjectname",
          "marks",
          "mark",
          "grade",
          "lettergrade",
        ].includes(norm(k)),
      ),
    );

  /* মূল টেবিলের পাশাপাশি আলাদা subject array এলেও একই তালিকায় মেশাও। */
  const subjectRows: SubjectRow[] = parseSubjects(mainRows ?? []);
  const otherTables: { title: string; rows: Record<string, unknown>[] }[] = [];
  extraTables.forEach((t) => {
    if (isSubjectTable(t.rows)) subjectRows.push(...parseSubjects(t.rows));
    else otherTables.push(t);
  });

  const isContinuous = (row: SubjectRow) => {
    const codes = row.code.split(/[^0-9]+/).filter(Boolean);
    const subj = row.subject.toLowerCase();
    return (
      codes.includes("147") ||
      codes.includes("156") ||
      subj.includes("physical education") ||
      subj.includes("career education") ||
      subj.includes("continuous")
    );
  };
  const mainSubjects = subjectRows.filter((row) => !isContinuous(row));
  const continuousSubjects = subjectRows.filter(isContinuous);

  const actionButtons = (
    <div className="mt-4 flex items-center justify-center print:hidden">
      <button
        type="button"
        onClick={onSearchAgain}
        className="rounded-l-full bg-[#38a8d8] px-5 py-1.5 text-[14px] font-semibold text-white transition hover:bg-[#2d94c0]"
      >
        Search Again
      </button>
      <button
        type="button"
        onClick={() => window.print()}
        className="rounded-r-full bg-[#00a651] px-5 py-1.5 text-[14px] font-semibold text-white transition hover:bg-[#008f45]"
      >
        Print
      </button>
    </div>
  );

  const infoTd = "border-b border-[#e3e3e3] px-3 py-2.5 align-top";
  const infoLabel = `${infoTd} w-[21%] text-[#333]`;
  const infoValue = `${infoTd} break-words text-[#222]`;

  const renderSubjectTable = (heading: string, rows: SubjectRow[]) => {
    if (!rows.length) return null;
    return (
      <>
        <h4 className="mt-7 text-center text-[16px] font-bold text-[#222] sm:text-[18px]">
          {heading}
        </h4>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-[14px] text-[#222] sm:text-[15px]">
            <thead>
              <tr className="bg-[#00a651] text-white">
                <th className="w-[92px] px-3 py-2.5 text-left font-bold">
                  Subject Code
                </th>
                <th className="px-3 py-2.5 text-left font-bold">Subject Name</th>
                <th className="w-[80px] px-3 py-2.5 text-left font-bold">Marks</th>
                <th className="w-[72px] px-3 py-2.5 text-left font-bold">Grade</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr
                  key={i}
                  className={`border-b border-[#e3e3e3] ${i % 2 ? "bg-[#f7f7f7]" : "bg-white"}`}
                >
                  <td className="whitespace-pre-line px-3 py-2.5 align-top">
                    {row.code || "—"}
                  </td>
                  <td className="px-3 py-2.5 align-top uppercase">
                    {row.subject || "—"}
                  </td>
                  <td className="px-3 py-2.5 align-top">{row.marks || "—"}</td>
                  <td className="px-3 py-2.5 align-top">{row.grade || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    );
  };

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
            <tr className="bg-[#00a651] text-white">
              {cols.map((c) => (
                <th key={c} className="px-3 py-2 text-left font-bold">
                  {prettyKey(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={i}
                className={`border-b border-[#e3e3e3] ${i % 2 ? "bg-[#f7f7f7]" : "bg-white"}`}
              >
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

  return (
    <div id="result-print-area" className="mx-auto max-w-[780px]">
      {/* টাইটেল — পাশে বাংলাদেশের লোগো */}
      <div className="grid grid-cols-[56px_1fr_56px] items-center gap-2 sm:grid-cols-[72px_1fr_72px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={asset("/bangladesh-logo.png")}
          alt="Bangladesh logo"
          width={148}
          height={148}
          className="h-14 w-14 rounded-full bg-white object-contain sm:h-[72px] sm:w-[72px]"
        />
        <h3 className="text-center text-[19px] font-bold leading-snug text-[#222] sm:text-[24px]">
          {title}
        </h3>
        <span aria-hidden="true" />
      </div>

      {actionButtons}

      <div
        className="mt-5 overflow-hidden rounded-[4px] border border-[#e0e0e0] bg-white shadow-sm"
        style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}
      >
        {/* Student Information Summary */}
        <h4 className="bg-[#00a651] px-4 py-2.5 text-[15px] font-bold text-white sm:text-[16px]">
          Student Information Summary
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-[14px] sm:text-[15px]">
            <tbody>
              {(roll || registration) && (
                <tr className="bg-[#f7f7f7]">
                  <td className={infoLabel}>Roll No</td>
                  <td className={infoValue}>{roll || "—"}</td>
                  <td className={infoLabel}>Registration No</td>
                  <td className={infoValue}>{registration || "[NOT SHOWN]"}</td>
                </tr>
              )}
              {name && (
                <tr className="bg-white">
                  <td className={infoLabel}>Name of Student</td>
                  <td className={infoValue} colSpan={3}>
                    {name}
                  </td>
                </tr>
              )}
              {father && (
                <tr className="bg-[#f7f7f7]">
                  <td className={infoLabel}>Father&apos;s Name</td>
                  <td className={infoValue} colSpan={3}>
                    {father}
                  </td>
                </tr>
              )}
              {mother && (
                <tr className="bg-white">
                  <td className={infoLabel}>Mother&apos;s Name</td>
                  <td className={infoValue} colSpan={3}>
                    {mother}
                  </td>
                </tr>
              )}
              <tr className="bg-[#f7f7f7]">
                <td className={infoLabel}>Board</td>
                <td className={infoValue}>{board}</td>
                <td className={infoLabel}>Session</td>
                <td className={infoValue}>{session || "—"}</td>
              </tr>
              {(group || type || gender) && (
                <tr className="bg-white">
                  <td className={infoLabel}>Group</td>
                  <td className={infoValue}>{group || "—"}</td>
                  <td className={infoValue} colSpan={2}>
                    {type && <span className="mr-6">Type: {type}</span>}
                    {gender && <span>Gender: {gender}</span>}
                  </td>
                </tr>
              )}
              {(resultText || dob) && (
                <tr className="bg-[#f7f7f7]">
                  <td className={infoLabel}>Result</td>
                  <td className={infoValue}>{resultText || "—"}</td>
                  <td className={infoLabel}>Date of Birth</td>
                  <td className={infoValue}>{dob || "—"}</td>
                </tr>
              )}
              {institute && (
                <tr className="bg-white">
                  <td className={infoLabel}>Name of Institute</td>
                  <td className={infoValue} colSpan={3}>
                    {institute}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="px-3 pb-5 sm:px-4">
          {renderSubjectTable("Subject-wise Grade/Marks", mainSubjects)}
          {renderSubjectTable(
            "Subject-Wise Grade/Marks for Continuous Assessment",
            continuousSubjects,
          )}

          {extraInfo.length > 0 && (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[440px] border-collapse text-[15px] text-[#222]">
                <tbody>
                  {extraInfo.map((f, i) => (
                    <tr
                      key={i}
                      className={`border-b border-[#e3e3e3] ${i % 2 ? "bg-[#f7f7f7]" : "bg-white"}`}
                    >
                      <td className="w-[30%] px-3 py-2 capitalize">{f.label}</td>
                      <td className="break-words px-3 py-2">{f.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {otherTables.map((t, i) => (
            <div key={i}>{renderExtraTable(t.title, t.rows)}</div>
          ))}
        </div>
      </div>

      {actionButtons}

      {/* ফুটার */}
      <div className="mt-6 rounded-lg bg-[#e5e5e5] px-4 py-4 text-right text-[12px] leading-relaxed text-[#555]">
        <p>Ministry of Education, Bangladesh</p>
        <p>ফলাফল শিক্ষা বোর্ডের অফিসিয়াল রেজাল্ট সিস্টেম থেকে নেওয়া</p>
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

  const searchAgain = () => {
    setResult(null);
    setError("");
    setCaptchaHint("");
    setRoll("");
    setReg("");
    setCaptcha("");
    loadCaptcha(exam);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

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
            <BoardResult
              data={result}
              exam={exam}
              year={year}
              boardValue={board}
              onSearchAgain={searchAgain}
            />
          </div>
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
