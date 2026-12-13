"use client";

import { useActionState, useEffect, useRef } from "react";
import { Download, Plus, Save } from "lucide-react";
import type { AState } from "@/app/%5Fdashboard/admin/actions";
import {
  addAssetAction,
  importCalendarAction,
  updatePostAction,
} from "@/app/%5Fdashboard/admin/marketing/actions";
import {
  CHANNEL_LABELS,
  CHANNELS,
  FORMAT_LABELS,
  FORMATS,
  GOAL_LABELS,
  GOALS,
  STATUS_LABELS,
  STATUSES,
  videoClipsToText,
} from "@/lib/marketing/calendar/schemas";
import type { MarketingPost } from "@/lib/marketing/calendar/queries";

const Msg = ({ s }: { s: AState }) => (
  <p
    className="a-msg"
    role="status"
    aria-live="polite"
    data-tone={s.error ? "error" : "ok"}
  >
    {s.error ?? s.ok}
  </p>
);

export function ImportCalendarForm({ files }: { files: string[] }) {
  const [state, action, pending] = useActionState<AState, FormData>(
    importCalendarAction,
    {},
  );
  if (files.length === 0)
    return (
      <p className="a-muted" style={{ margin: 0 }}>
        אין קבצי תוכנית ב-<bdi dir="ltr">ops/marketing/calendar/</bdi>
      </p>
    );
  return (
    <form action={action} className="m-import">
      <label className="a-field">
        קובץ תוכנית
        <select name="campaign" className="a-select" required>
          {files.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </label>
      <label className="a-toggle">
        <input type="checkbox" name="force" />
        לדרוס גם פוסטים שכבר אושרו
      </label>
      <button disabled={pending} className="a-btn a-btn-primary">
        <Download size={16} aria-hidden="true" />
        {pending ? "מייבא..." : "ייבוא תוכנית"}
      </button>
      <Msg s={state} />
    </form>
  );
}

export function PostEditForm({ post }: { post: MarketingPost }) {
  const [state, action, pending] = useActionState<AState, FormData>(
    updatePostAction,
    {},
  );
  const v = post.visual;
  return (
    <form action={action} className="m-form">
      <input type="hidden" name="postId" value={post.id} />
      <fieldset>
        <legend>תזמון ומיקום</legend>
        <div className="m-fields">
          <label className="a-field">
            תאריך
            <input
              type="date"
              name="date"
              className="a-input"
              defaultValue={post.date}
              required
            />
          </label>
          <label className="a-field">
            שבוע
            <input
              type="number"
              name="week"
              min={1}
              max={53}
              className="a-input"
              defaultValue={post.week}
              required
            />
          </label>
          <label className="a-field">
            ערוץ
            <select
              name="channel"
              className="a-select"
              defaultValue={post.channel}
            >
              {CHANNELS.map((c) => (
                <option key={c} value={c}>
                  {CHANNEL_LABELS[c]}
                </option>
              ))}
            </select>
          </label>
          <label className="a-field">
            פורמט
            <select
              name="format"
              className="a-select"
              defaultValue={post.format}
            >
              {FORMATS.map((c) => (
                <option key={c} value={c}>
                  {FORMAT_LABELS[c]}
                </option>
              ))}
            </select>
          </label>
          <label className="a-field">
            מטרה
            <select name="goal" className="a-select" defaultValue={post.goal}>
              {GOALS.map((c) => (
                <option key={c} value={c}>
                  {GOAL_LABELS[c]}
                </option>
              ))}
            </select>
          </label>
          <label className="a-field">
            סטטוס
            <select
              name="status"
              className="a-select"
              defaultValue={post.status}
            >
              {STATUSES.map((c) => (
                <option key={c} value={c}>
                  {STATUS_LABELS[c]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>תוכן</legend>
        <div className="m-fields">
          <label className="a-field m-wide">
            כותרת
            <input
              name="title"
              className="a-input"
              defaultValue={post.title}
              required
              maxLength={300}
            />
          </label>
          <label className="a-field m-wide">
            קהל יעד
            <input
              name="audience"
              className="a-input"
              defaultValue={post.audience}
              maxLength={500}
            />
          </label>
          <label className="a-field m-wide">
            הוק (פתיחה)
            <textarea
              name="hook"
              className="a-textarea"
              rows={2}
              defaultValue={post.hook}
              maxLength={1000}
            />
          </label>
          <label className="a-field m-wide">
            טקסט הפוסט
            <textarea
              name="text"
              className="a-textarea"
              rows={8}
              defaultValue={post.text}
              maxLength={10000}
            />
          </label>
          <label className="a-field m-wide">
            קריאה לפעולה
            <input
              name="cta"
              className="a-input"
              defaultValue={post.cta}
              maxLength={500}
            />
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>ויז׳ואל</legend>
        <div className="m-fields">
          <label className="a-field">
            סוג ויז׳ואל
            <input
              name="visualType"
              className="a-input"
              defaultValue={v.type}
              maxLength={100}
            />
          </label>
          <label className="a-field">
            טקסט על התמונה (overlay)
            <input
              name="overlay"
              className="a-input"
              defaultValue={v.overlay ?? ""}
              maxLength={1000}
            />
          </label>
          <label className="a-field m-wide">
            פרומפטים (אחד בכל שורה)
            <textarea
              name="visualPrompts"
              className="a-textarea"
              rows={5}
              dir="auto"
              defaultValue={v.prompts.join("\n")}
            />
          </label>
          <label className="a-field m-wide">
            קליפים לווידאו (מספר, או תיאור אחד בכל שורה)
            <textarea
              name="videoClips"
              className="a-textarea"
              rows={2}
              dir="auto"
              defaultValue={videoClipsToText(v.videoClips)}
            />
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>מדידה ופרסום</legend>
        <div className="m-fields">
          <label className="a-field">
            שם המדד
            <input
              name="metricName"
              className="a-input"
              defaultValue={post.metricName}
              maxLength={200}
            />
          </label>
          <label className="a-field">
            יעד
            <input
              type="number"
              name="metricTarget"
              min={0}
              className="a-input"
              defaultValue={post.metricTarget}
              required
            />
          </label>
          <label className="a-field">
            תוצאה בפועל
            <input
              type="number"
              name="metricActual"
              min={0}
              className="a-input"
              defaultValue={post.metricActual ?? ""}
            />
          </label>
          <label className="a-field m-wide">
            קישור לפוסט שפורסם
            <input
              type="url"
              name="publishedUrl"
              dir="ltr"
              className="a-input"
              placeholder="https://"
              defaultValue={post.publishedUrl ?? ""}
            />
          </label>
          <label className="a-field m-wide">
            הערות
            <textarea
              name="notes"
              className="a-textarea"
              rows={3}
              defaultValue={post.notes}
              maxLength={5000}
            />
          </label>
        </div>
      </fieldset>

      <div className="m-actions">
        <button disabled={pending} className="a-btn a-btn-primary">
          <Save size={16} aria-hidden="true" />
          {pending ? "שומר..." : "שמירה"}
        </button>
        <Msg s={state} />
      </div>
    </form>
  );
}

export function AssetAddForm({ postId }: { postId: string }) {
  const [state, action, pending] = useActionState<AState, FormData>(
    addAssetAction,
    {},
  );
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="m-form">
      <input type="hidden" name="postId" value={postId} />
      <div className="m-fields">
        <label className="a-field">
          סוג
          <select name="kind" className="a-select" defaultValue="image">
            <option value="image">תמונה</option>
            <option value="video">וידאו</option>
          </select>
        </label>
        <label className="a-field">
          מקור
          <input
            name="source"
            className="a-input"
            dir="ltr"
            placeholder="higgsfield"
            maxLength={60}
          />
        </label>
        <label className="a-field m-wide">
          כתובת הקובץ
          <input
            type="url"
            name="url"
            dir="ltr"
            className="a-input"
            placeholder="https://"
            required
          />
        </label>
        <label className="a-field">
          מזהה משימה (אופציונלי)
          <input
            name="sourceRef"
            dir="ltr"
            className="a-input"
            maxLength={200}
          />
        </label>
        <label className="a-field m-wide">
          פרומפט (אופציונלי)
          <textarea
            name="prompt"
            className="a-textarea"
            rows={2}
            dir="auto"
            maxLength={4000}
          />
        </label>
      </div>
      <div className="m-actions">
        <button disabled={pending} className="a-btn">
          <Plus size={16} aria-hidden="true" />
          {pending ? "מצרף..." : "צירוף קובץ"}
        </button>
        <Msg s={state} />
      </div>
    </form>
  );
}
