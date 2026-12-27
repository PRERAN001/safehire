"use client";

import { useState } from "react";
import { AudioLines, Check, CodeXml, Play, Terminal } from "lucide-react";
import styles from "./hero.module.css";

const people = [
  { name: "Maya", role: "Interviewer" },
  { name: "Alex", role: "Candidate" },
];

export default function MidpointPreview() {
  const [point, setPoint] = useState(12);
  const [lastRun, setLastRun] = useState(12);
  const [runCount, setRunCount] = useState(0);

  function run() {
    setLastRun(point);
    setRunCount(count => count + 1);
  }

  return (
    <section className={styles.window} aria-label="Interactive interview preview">
      <div className={styles.bar}>
        <span className={styles.dots} aria-hidden="true"><i /><i /><i /></span>
        <span className={styles.file}><CodeXml size={18} /> solution.py</span>
        <span className={styles.language}>Python</span>
        <button onClick={run} type="button"><Play size={13} fill="currentColor" />Run code</button>
      </div>
      <div className={styles.body}>
        <div className={styles.editor}>
          <ol className={styles.source} aria-label="Python example">
            <li><span># Find the midpoint of two numbers</span></li>
            <li><b>def</b> <em>midpoint</em>(a, b):</li>
            <li>{"    "}<b>return</b> (a + b) / <strong>2</strong><i className={styles.cursor} data-name="Alex" /></li>
            <li />
            <li>result = <em>midpoint</em>(<strong>4</strong>, <strong>{point}</strong>)</li>
            <li><em>print</em>(result)</li>
          </ol>
          <div className={styles.adjust}>
            <label htmlFor="example-bound">Input b</label>
            <input id="example-bound" type="range" min="6" max="20" value={point} onChange={event => setPoint(Number(event.target.value))} />
            <output htmlFor="example-bound">{point}</output>
          </div>
          <div className={styles.terminal}>
            <span><Terminal size={15} />Output</span>
            <div key={runCount} aria-live="polite">
              <code>midpoint(4, {lastRun}) → {(4 + lastRun) / 2}</code>
              {lastRun === point ? <Check size={16} /> : <small>Run to update</small>}
            </div>
          </div>
        </div>
        <div className={styles.people}>
          {people.map(({ name, role }) => (
            <div key={name} className={styles.person}>
              <div className={styles.avatar} aria-hidden="true">{name[0]}</div>
              <span>{name} <small>· {role}</small></span>
              <AudioLines size={17} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
