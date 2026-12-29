const PROFILE = "https://github.com/safwanhk/";

/**
 * GitHub mark. On hover the solid logo steps back and the cat draws itself in
 * its place, opens its eyes and wags its tail. The motion lives in globals.css.
 */
export function GithubButton() {
  return (
    <a
      href={PROFILE}
      target="_blank"
      rel="noopener noreferrer"
      className="gh"
      aria-label="GitHub profile (opens in a new tab)"
      title="GitHub: safwanhk"
    >
      <svg className="gh__ring" viewBox="0 0 36 36" fill="none" aria-hidden>
        <circle cx="18" cy="18" r="17.25" pathLength="1" />
      </svg>
      <svg className="gh__mark" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
        <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
      </svg>
      <svg className="gh__cat" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          className="gh__body"
          pathLength="1"
          d="M16 22v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"
        />
        <path className="gh__tail" pathLength="1" d="M9 19c-5 1.5-5-2.5-7-3" />
        <g className="gh__eyes" fill="currentColor">
          <ellipse cx="9.4" cy="9.2" rx="1.35" ry="1.75" />
          <ellipse cx="15.6" cy="9.2" rx="1.35" ry="1.75" />
        </g>
      </svg>
    </a>
  );
}
