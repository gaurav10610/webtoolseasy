export function H1Heading({
  heading,
}: Readonly<{
  heading: string;
}>) {
  return (
    <h1 className="text-center text-2xl font-bold tracking-tight text-slate-900 md:text-4xl dark:text-white">
      {heading}
    </h1>
  );
}

export function H2Heading({
  heading,
}: Readonly<{
  heading: string;
}>) {
  return (
    <h2 className="text-center text-xl font-semibold text-slate-700 md:text-2xl dark:text-slate-200">
      {heading}
    </h2>
  );
}
