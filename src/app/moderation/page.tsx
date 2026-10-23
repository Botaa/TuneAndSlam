import TabModeration from "@/components/tab-moderation";
export const metadata = { title: "Tab moderation | TuneAndSlam", robots: { index: false, follow: false } };
export default function ModerationPage() {
  return <main id="main" className="shell"><section className="intro"><p className="eyebrow">COMMUNITY</p><h1>Tab moderation<span>.</span></h1><p>Review contributions and handle reports. Access is restricted to configured moderators.</p></section><TabModeration /></main>;
}
