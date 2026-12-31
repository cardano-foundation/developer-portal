import React, { memo } from "react";
import Link from "@docusaurus/Link";
import clsx from "clsx";

import { Categories, Properties } from "@site/src/data/builder-tools/catalog";
import { isRecent, getToolBlurb } from "@site/src/utils/toolDisplay";
import ToolIcon from "@site/src/components/ToolIcon";
import MaintainerPickBadge from "@site/src/components/MaintainerPickBadge";

import browse from "@site/src/components/browse/browser.module.css";
import styles from "./styles.module.css";

// Two chips fit one line at the narrowest card; the tool's page has them
// all. The pick badge takes the place of one, and so does the category in a
// flat list.
const MAX_CHIPS = 2;

// One tool in the directory list. The title is the link and is stretched over
// the card, so the link's name is the tool's name alone and the description
// and chips stay plain text. `showCategory` is for flat lists, where no group
// heading names the category.
function ToolCard({ tool, showCategory = false }) {
  const categoryDef = Categories[tool.category];
  const properties = tool.properties.filter((p) => Properties[p]);
  const taken = (tool.maintainerPick ? 1 : 0) + (showCategory ? 1 : 0);
  const shown = properties.slice(0, MAX_CHIPS - taken);
  const hasMeta = tool.maintainerPick || showCategory || properties.length > 0;

  return (
    <article className={clsx(browse.card, styles.card)}>
      <div className={styles.head}>
        <ToolIcon tool={tool} size="row" />
        <h3 className={styles.title}>
          <Link to={`/tools/${tool.slug}/`} className={styles.link}>
            {tool.title}
          </Link>
        </h3>
        {isRecent(tool) && (
          <span className={clsx("badge badge--primary", styles.newBadge)}>New</span>
        )}
      </div>
      <p className={styles.description}>{getToolBlurb(tool)}</p>
      {hasMeta && (
        <div className={styles.meta}>
          {tool.maintainerPick && <MaintainerPickBadge />}
          {showCategory && categoryDef && (
            <span className={clsx("badge badge--secondary", styles.chip)}>
              {categoryDef.label}
            </span>
          )}
          {shown.map((p) => (
            <span key={p} className={clsx("badge badge--secondary", styles.chip)}>
              {Properties[p].label}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}

export default memo(ToolCard);
