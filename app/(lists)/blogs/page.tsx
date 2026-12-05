import type { Metadata } from "next";
import ContentBrowser from "@/components/ContentBrowser";
import { getAllBlogs, toListItem } from "@/lib/microcms";
import { site } from "@/data/site";
import styles from "@/app/site.module.css";

export const revalidate = 60;

export const metadata: Metadata = {
  title: site.labels.blogs.title,
  description: site.labels.blogs.description,
};

export default async function BlogsPage() {
  const contents = await getAllBlogs();

  return (
    <>
      <div className={styles.heroBg} aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>{site.labels.blogs.title}</h1>
        <p className={styles.muted}>{site.labels.blogs.description}</p>
      </div>
      <ContentBrowser basePath="/blogs" items={contents.map(toListItem)} />
    </>
  );
}
