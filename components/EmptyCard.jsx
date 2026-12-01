const EmptyCard = () => {
  return (
    <div className="absolute left-0 top-12 z-[999] w-full rounded-md bg-white p-4 shadow-lg ring-1 ring-zinc-900/10 dark:bg-lighterDark dark:text-zinc-300 dark:ring-white/10">
      <p className="text-sm font-light">No results found!</p>
    </div>
  );
};

export default EmptyCard;
