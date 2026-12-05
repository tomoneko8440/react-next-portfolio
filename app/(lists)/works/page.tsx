import type { Metadata } from "next";
import ContentBrowser from "@/components/ContentBrowser";
import { getAllWorks, toListItem } from "@/lib/microcms";
import { site } from "@/data/site";
import styles from "@/app/site.module.css";

export const revalidate = 60;

export const metadata: Metadata = {
  title: site.labels.works.title,
  description: site.labels.works.description,
};

export default async function WorksPage() {
  const contents = await getAllWorks();

  return (
    <>
      <div className={styles.heroBg} aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>{site.labels.works.title}</h1>
        <p className={styles.muted}>{site.labels.works.description}</p>
      </div>
      <ContentBrowser basePath="/works" items={contents.map(toListItem)} />
    </>
  );
}
