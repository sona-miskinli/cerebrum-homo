import { useEffect, useRef } from 'react';
import { EVIDENCE_TEXT } from '../content/evidence.ts';
import { EVIDENCE_LEVELS } from '../content/schema.ts';
import { EvidenceLabel } from './EvidenceLabel.tsx';

const REPO_URL = 'https://github.com/sona-miskinli/cerebrum-homo';
const CC_BY_URL = 'https://creativecommons.org/licenses/by/4.0/';

/** A link that opens in a new tab, like the source links in the info panel. */
function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

/**
 * The text of the About page (spec §6.8): what the project is, its "sober" principles
 * (spec §5), the evidence legend (spec §7.2), the model credit (models/SOURCE.md), the
 * medical note and the licenses (spec §11). Kept apart from the dialog so tests can render it.
 */
export function AboutContent() {
  return (
    <>
      <section aria-labelledby="about-what">
        <h3 id="about-what">What this is</h3>
        <p>
          Cerebrum homo is an interactive 3D map of the human brain for curious people, with no
          background in neuroscience needed. Click a part of the brain to see what it is involved
          in, how strong the evidence is for each claim, and what scientists don&rsquo;t know yet.
        </p>
        <p>
          A lot of popular writing about the brain is full of myths and hype. This site tries to say
          only what the evidence supports, and how firmly it supports it.
        </p>
      </section>

      <section aria-labelledby="about-rules">
        <h3 id="about-rules">The &ldquo;sober&rdquo; rules</h3>
        <ul>
          <li>
            <strong>Every claim has a source.</strong> Textbooks and review papers come first; news
            articles and blogs are avoided. The sources are listed under each structure.
          </li>
          <li>
            <strong>Every claim shows how strong the evidence is</strong> (see below).
          </li>
          <li>
            <strong>Every structure has a &ldquo;What we don&rsquo;t know&rdquo; note.</strong>
          </li>
          <li>
            <strong>No &ldquo;one region, one function&rdquo;.</strong> Brain structures are
            described as <em>involved in</em> things like memory or movement, working together with
            other structures in networks, not as &ldquo;the center&rdquo; of them.
          </li>
          <li>
            <strong>Real anatomy.</strong> The 3D model comes from an anatomical atlas, not an
            artist&rsquo;s drawing.
          </li>
        </ul>
      </section>

      <section aria-labelledby="about-evidence">
        <h3 id="about-evidence">How strong is the evidence?</h3>
        <dl className="about-legend">
          {EVIDENCE_LEVELS.map((level) => (
            <div key={level}>
              <dt>
                <EvidenceLabel level={level} />
              </dt>
              <dd>{EVIDENCE_TEXT[level].meaning}.</dd>
            </div>
          ))}
        </dl>
        <p>The color is only an aid: every label also says its level in words.</p>
      </section>

      <section aria-labelledby="about-model">
        <h3 id="about-model">The 3D model</h3>
        <p>
          3D brain model: <cite>3D Reference Organ for Brain, Male v1.3</cite> by Kristen Browne and
          Heidi Schlehlein, Human Reference Atlas (HuBMAP, NIH),{' '}
          <ExternalLink href="https://doi.org/10.48539/HBM929.XKCL.339">
            https://doi.org/10.48539/HBM929.XKCL.339
          </ExternalLink>
          , licensed <ExternalLink href={CC_BY_URL}>CC BY 4.0</ExternalLink>. Based on the Allen
          Human Reference Atlas &ndash; 3D, 2020 (
          <ExternalLink href="https://doi.org/10.1002/cne.24080">Ding et al., 2016</ExternalLink>).
          Modified: simplified and compressed for the web. No structure was added, moved or redrawn.
        </p>
        <p>
          <strong>Both halves of this brain are mirror images.</strong> The atlas the model is built
          on maps one half (hemisphere) of the brain; the Human Reference Atlas mirrored it to make
          a whole brain. Real brains are not perfectly symmetric: the two halves differ a little in
          shape and size (
          <ExternalLink href="https://doi.org/10.1038/nrn1009">
            Toga &amp; Thompson, 2003
          </ExternalLink>
          ).
        </p>
      </section>

      <section aria-labelledby="about-medical">
        <h3 id="about-medical">Not medical advice</h3>
        <p>
          Cerebrum homo is for learning only. It does not give medical advice and cannot help
          diagnose or treat anything. If you have questions about your own health or someone
          else&rsquo;s, please talk to a doctor or another qualified health professional.
        </p>
      </section>

      <section aria-labelledby="about-licenses">
        <h3 id="about-licenses">Licenses</h3>
        <ul>
          <li>
            <strong>Code:</strong>{' '}
            <ExternalLink href={`${REPO_URL}/blob/main/LICENSE`}>MIT License</ExternalLink>. The
            source code is on <ExternalLink href={REPO_URL}>GitHub</ExternalLink>.
          </li>
          <li>
            <strong>Written content</strong> (the texts about the brain):{' '}
            <ExternalLink href={CC_BY_URL}>CC BY 4.0</ExternalLink>. You may share and adapt it, as
            long as you give credit.
          </li>
          <li>
            <strong>3D model:</strong> <ExternalLink href={CC_BY_URL}>CC BY 4.0</ExternalLink>, see
            the credit above.
          </li>
          <li>
            <strong>Built with</strong> React, three.js, React Three Fiber, drei, Zustand and Zod,
            all open source under the MIT License.
          </li>
        </ul>
      </section>
    </>
  );
}

export interface AboutDialogProps {
  open: boolean;
  onClose: () => void;
}

/**
 * The About page as a full-page overlay (plan §5.3). It is a native `<dialog>` opened with
 * `showModal()`: the browser then keeps keyboard focus inside it, closes it with Escape and
 * puts focus back on the About button afterwards.
 */
export function AboutDialog({ open, onClose }: AboutDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} className="about" aria-labelledby="about-title" onClose={onClose}>
      <div className="about-inner">
        <header className="about-header">
          <h2 id="about-title">About Cerebrum homo</h2>
          <button type="button" className="about-close" onClick={onClose}>
            Close
          </button>
        </header>
        <AboutContent />
      </div>
    </dialog>
  );
}
