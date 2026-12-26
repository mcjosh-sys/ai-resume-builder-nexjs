
export type PageProps<
    Params extends Record<string, string | string[]> = Record<never, never>,
    SearchParams extends Record<string, string | string[]> = Record<never, never>
> = {
    params: Promise<Params>;
    searchParams: Promise<SearchParams>;
};
