import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, CodeXml, FileCode2, History, Link2,
  LockKeyhole, Terminal, Video,
} from "lucide-react";
import Brand from "@/components/Brand";
import ThemeSwitch from "@/components/ThemeSwitch";
import Ribbon from "@/components/Ribbon";
import StickyHeader from "./StickyHeader";
import MidpointPreview from "./MidpointPreview";
import "./landing.css";

const steps = [
  { Icon: LockKeyhole, title: "Create a private room", detail: "Sign in as an interviewer and set a password for the session." },
  { Icon: Link2, title: "Invite your candidate", detail: "Share the room link and password. Your candidate joins from their browser." },
  { Icon: CodeXml, title: "Solve a problem together", detail: "Talk through the approach on video, edit the same file and run the code." },
];

const tools = [
  { Icon: FileCode2, title: "Shared editor", detail: "See each other’s cursors and edits as they happen in Monaco." },
  { Icon: Video, title: "Video calls", detail: "Keep the conversation beside your code with a direct WebRTC call." },
  { Icon: Terminal, title: "Sandboxed execution", detail: "Run code with Judge0 and review the output, exit code and runtime together." },
];

export default function LandingPage() {
  return (
    <div className="site">
      <StickyHeader>
        <div className="wrap navigation">
          <Brand />
          <nav aria-label="Main navigation">
            <a href="#workflow">How it works</a>
            <a href="#inside">Workspace</a>
            <a href="#history">Interview history</a>
          </nav>
          <div className="nav-actions">
            <ThemeSwitch />
            <Link className="sign-in" href="/login">Sign in <ArrowUpRight size={15} /></Link>
          </div>
        </div>
      </StickyHeader>
      <main>
        <section className="intro-stage">
          <div className="ribbons" aria-hidden="true"><Ribbon /><Ribbon /></div>
          <div className="intro-copy">
            <h1>Code together.<br /><span>Hire with clarity.</span></h1>
            <p>Run technical interviews in a private workspace with live video, a shared code editor and instant results.</p>
            <div className="intro-links">
              <Link className="action" href="/?action=room">Create a room <ArrowRight size={17} /></Link>
              <Link className="action alternate" href="/?action=join">Join a room</Link>
            </div>
          </div>
          <div id="inside" className="wrap workspace-demo">
            <MidpointPreview />
            <div className="tool-list">
              {tools.map(({ Icon, title, detail }) => (
                <article key={title}>
                  <h3><Icon size={20} />{title}</h3>
                  <p>{detail}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="workflow" className="workflow">
          <div className="wrap split">
            <h2>How it works</h2>
            <ol>
              {steps.map(({ Icon, title, detail }) => (
                <li key={title}>
                  <Icon size={24} />
                  <div><h3>{title}</h3><p>{detail}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section id="history" className="wrap split past">
          <div>
            <h2>Interview history</h2>
            <Link className="action" href="/?action=room">My interviews <ArrowRight size={17} /></Link>
          </div>
          <div>
            <h3><History size={20} />Pick up where you left off</h3>
            <p>Find a past interview by date or participant, or jump back into an active room. Interviewers can also review the final code and run results while the report is available.</p>
          </div>
        </section>
      </main>
      <footer className="wrap">
        <Brand />
        <nav aria-label="Footer">
          <a href="#workflow">How it works</a>
          <a href="#inside">Workspace</a>
          <a href="https://github.com/unemployedgang/minorproject" target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={14} /></a>
        </nav>
      </footer>
    </div>
  );
}
