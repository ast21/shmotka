export type Breadcrumb = {
    href: string;
    label: string;
};
export declare function Breadcrumbs({ parents, title }: {
    parents: readonly Breadcrumb[];
    title: string;
}): import("react").JSX.Element;
