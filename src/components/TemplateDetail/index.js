import React from "react";
import Layout from "@theme/Layout";
import Head from "@docusaurus/Head";
import { PageMetadata } from "@docusaurus/theme-common";
import ogCards from "@site/static/img/og/pages/manifest.json";
import Link from "@docusaurus/Link";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import clsx from "clsx";

import ExternalArrow from "@site/src/components/ExternalArrow";
import GitHubIcon from "@site/src/components/GitHubIcon";
import PageCTA from "@site/src/components/PageCTA";
import MaintainerPickBadge from "@site/src/components/MaintainerPickBadge";
import {
  Templates,
  Frameworks,
  Sdks,
  Wallets,
} from "@site/src/data/templates/catalog";

import styles from "./styles.module.css";
import { EXTERNAL_LINK_PROPS } from "@site/src/utils/externalLink";
import useCopyToClipboard from "@site/src/utils/useCopyToClipboard";

function CopyButton({ text }) {
  const [copied, copy] = useCopyToClipboard();

  return (
    <button
      type="button"
      onClick={() => copy(text)}
      className={styles.copyButton}
      aria-label="Copy to clipboard"
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

// A code block with the command on one line (scrolls if long) and a small copy
// button in the corner, like a normal docs code block.
function CodeBlock({ code }) {
  return (
    <div className={styles.codeBlock}>
      <div className={styles.codeBar}>
        <span className="monoKicker">Terminal</span>
        <CopyButton text={code} />
      </div>
      <pre className={styles.codePre}>
        <code>{code}</code>
      </pre>
    </div>
  );
}

// Sentences from a template's `detail` override (templates.js): plain strings
// mixed with { label, to } internal or { label, href } external links.
function Segments({ segments }) {
  return segments.map((seg, i) => {
    if (typeof seg === "string") {
      return <React.Fragment key={i}>{seg}</React.Fragment>;
    }
    return seg.to ? (
      <Link key={i} to={seg.to}>
        {seg.label}
      </Link>
    ) : (
      <Link key={i} href={seg.href} {...EXTERNAL_LINK_PROPS}>
        {seg.label}
      </Link>
    );
  });
}

function MetaRow({ label, value }) {
  if (!value) return null;
  return (
    <div className={styles.metaRow}>
      <span className={styles.metaLabel}>{label}</span>
      <span className={styles.metaValue}>{value}</span>
    </div>
  );
}

function NotFound() {
  return (
    <Layout title="Template not found">
      <main className={clsx("container", styles.detail, styles.detailInner)}>
        <h1>Template not found</h1>
        <p>
          This template may have been renamed or removed.{" "}
          <Link to="/templates">Back to templates</Link>.
        </p>
      </main>
    </Layout>
  );
}

export default function TemplateDetail({ slug }) {
  const { siteConfig } = useDocusaurusContext();
  const template = Templates.find((t) => t.slug === slug);

  if (!template) return <NotFound />;

  const repository = siteConfig.customFields?.repository;
  const branch = siteConfig.customFields?.branch;
  const editUrl =
    repository && branch
      ? `${repository}/edit/${branch}/src/data/templates/templates.js`
      : repository;

  const pageTitle = `${template.title}, Cardano dApp template`;
  const pageDescription = template.description;
  const detail = template.detail;

  return (
    <Layout title={pageTitle} description={pageDescription}>
      <Head>
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={pageDescription} />
      </Head>
      <PageMetadata image={ogCards.templates} />
      {/* PageCTA brings its own container, so it sits beside the inner one
          rather than inside it. Keeping it within <main> leaves the edit link
          inside a landmark. */}
      <main className={styles.detail}>
        <div className={clsx("container", styles.detailInner)}>
          <Link to="/templates" className={styles.backLink}>
            ← Back to templates
          </Link>

          <header className={styles.header}>
            {template.maintainerPick && (
              <MaintainerPickBadge className={styles.pickBadge} starSize={14} />
            )}
            <h1 className={styles.title}>{template.title}</h1>
          </header>

          <div className={styles.columns}>
            <div className={styles.main}>
              <p className={styles.description}>{template.description}</p>

              {detail?.guide ? (
                <p className={styles.guideNote}>
                  <Segments segments={detail.guide} />
                </p>
              ) : (
                <p className={styles.guideNote}>
                  New to building on Cardano? Start with the{" "}
                  <Link to="/docs/developers/curriculum/dapps/your-first-dapp">
                    Build a dApp guide
                  </Link>
                  .
                </p>
              )}

              <h2 className={styles.sectionHeading}>Get started</h2>
              {detail?.prereqs ? (
                <p className={styles.guideNote}>
                  <Segments segments={detail.prereqs} />
                </p>
              ) : (
                <p className={styles.guideNote}>
                  You need Node.js 20.19+, a Cardano wallet browser extension, and a
                  provider API key from{" "}
                  <Link href="https://demeter.run/" {...EXTERNAL_LINK_PROPS}>Demeter</Link>, which has a
                  free tier. Get test ADA from the{" "}
                  <Link to="/docs/developers/curriculum/start-building/networks-and-test-ada#get-test-ada">
                    faucet
                  </Link>
                  .
                </p>
              )}
              <ol className={styles.steps}>
                <li>
                  Scaffold the project into a new <code>my-app</code> folder:
                  <CodeBlock code={template.command} />
                </li>
                {detail?.steps ? (
                  detail.steps.map((step, i) => (
                    <li key={i}>
                      <Segments segments={step.lead} />
                      {step.code && <CodeBlock code={step.code} />}
                    </li>
                  ))
                ) : (
                  <>
                    <li>
                      Install dependencies and start the dev server:
                      <CodeBlock code={`cd my-app\nnpm install\ncp .env.example .env\nnpm run dev`} />
                    </li>
                    <li>
                      Set the env values from the template README, then start building.
                    </li>
                  </>
                )}
              </ol>
              {detail?.after && (
                <p className={styles.guideNote}>
                  <Segments segments={detail.after} />
                </p>
              )}
              <Link
                href={template.githubUrl}
                className={styles.readmeLink}
                {...EXTERNAL_LINK_PROPS}
              >
                <GitHubIcon size={16} />
                Read the template README on GitHub
                <ExternalArrow />
              </Link>
            </div>

            <aside className={styles.metaCard}>
              <MetaRow label="Framework" value={Frameworks[template.framework]?.label} />
              <MetaRow label="SDK" value={Sdks[template.sdk]?.label} />
              <MetaRow label="Wallet" value={Wallets[template.wallet]?.label} />
              <Link
                href={template.githubUrl}
                className={clsx("button button--outline button--primary button--block", styles.sourceButton)}
                {...EXTERNAL_LINK_PROPS}
              >
                <GitHubIcon size={18} />
                View source on GitHub
                <ExternalArrow />
              </Link>
            </aside>
          </div>
        </div>
        {editUrl && (
          <PageCTA
            title="Spotted something off?"
            description="This directory is open source. Open a pull request to update or correct this entry."
            buttons={[{ href: editUrl, label: `Edit ${template.title} on GitHub` }]}
          />
        )}
      </main>
    </Layout>
  );
}
