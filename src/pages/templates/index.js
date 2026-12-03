import React from "react";
import Head from "@docusaurus/Head";
import { PageMetadata } from "@docusaurus/theme-common";
import ogCards from "@site/static/img/og/pages/manifest.json";
import Layout from "@theme/Layout";
import Link from "@docusaurus/Link";
import clsx from "clsx";

import PageCTA from "@site/src/components/PageCTA";
import TemplatesHero from "@site/src/components/TemplatesHero";
import {
  SortedTemplates,
  Frameworks,
  Sdks,
  Wallets,
} from "@site/src/data/templates/catalog";

import browse from "@site/src/components/browse/browser.module.css";
import directory from "@site/src/components/browse/directory.module.css";
import heroStyles from "@site/src/components/TemplatesHero/styles.module.css";
import styles from "./starters.module.css";

const TITLE = "Cardano dApp Templates";
const DESCRIPTION = "Runnable dApp starters you can scaffold in one command";
// The hero carries the fuller line; DESCRIPTION stays the terse meta version.
const HERO_DESCRIPTION =
  "Scaffold a wallet-connected dApp and start building.";
const CONTRIBUTE_DOC =
  "https://github.com/cardano-foundation/developer-portal/blob/staging/examples/templates/README.md";

// One fact about a template, as a badge. The label is for screen readers.
function Fact({ label, value }) {
  return (
    <span className="badge badge--secondary">
      <span className={directory.srOnly}>{label}: </span>
      {value}
    </span>
  );
}

// One template. The title is the link and is stretched over the card, so the
// link's name is the template's name alone. The scaffold command is on the
// template's own page, next to what it needs before it runs.
function TemplateCard({ template }) {
  return (
    <article className={clsx(browse.card, styles.card)}>
      <h2 className={styles.title}>
        <Link to={`/templates/${template.slug}/`} className={styles.link}>
          {template.title}
        </Link>
      </h2>
      <p className={styles.description}>{template.description}</p>
      <div className={styles.facts}>
        <Fact label="Framework" value={Frameworks[template.framework].label} />
        <Fact label="SDK" value={Sdks[template.sdk].label} />
        <Fact label="Wallet" value={Wallets[template.wallet].label} />
      </div>
    </article>
  );
}

export default function Templates() {
  return (
    <Layout title={TITLE} description={DESCRIPTION}>
      <Head>
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESCRIPTION} />
      </Head>
      <PageMetadata image={ogCards.templates} />
      {/* The hero carries the page's h1, so it sits inside the main landmark
          with everything else. It keeps its own width: the band is shared
          with the Contracts tab and must not move across the switch. */}
      <main>
        <TemplatesHero
          title={TITLE}
          description={HERO_DESCRIPTION}
          meta={
            <span className={heroStyles.metaText}>
              {SortedTemplates.length}{" "}
              {SortedTemplates.length === 1 ? "template" : "templates"}
            </span>
          }
        />
        <div className={directory.page}>
          <div className={clsx("container", styles.templates)}>
            <p className={styles.note}>
              Each template lives in the portal repository, where CI builds it on every change to it
              and once a week.
            </p>
            <ul className={styles.grid}>
              {SortedTemplates.map((template) => (
                <li key={template.slug}>
                  <TemplateCard template={template} />
                </li>
              ))}
            </ul>
          </div>
          <PageCTA
            title="Built a template others can scaffold?"
            description="Add it to the portal repository. The guide lists what a template needs."
            buttons={[{ href: CONTRIBUTE_DOC, label: "Contribute a template" }]}
          />
        </div>
      </main>
    </Layout>
  );
}
