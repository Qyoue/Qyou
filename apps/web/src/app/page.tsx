import Link from 'next/link';
import { CategoryLink } from '@/components/catalog/category-link';
import { SearchForm } from '@/components/catalog/search-form';
import { EmptyState, UnavailableState } from '@/components/catalog/states';
import { buttonClasses } from '@/components/ui/button';
import { fetchCategories, fetchCities } from '@/lib/catalog';

const STEPS = [
  ['Describe the job', 'Pick a task and a city.'],
  ['Compare quotes', 'See each price, profile and what Qyou has checked.'],
  ['Choose your preferred assistant', 'Your choice is recorded on your request.'],
] as const;

export default async function HomePage() {
  const [categories, cities] = await Promise.all([fetchCategories(), fetchCities()]);
  const categoryList = categories.status === 'ok' ? categories.data.items : [];
  const cityList = cities.status === 'ok' ? cities.data.items : [];

  return (
    <main>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1.25fr_1fr] lg:items-center">
        <div>
          <h1 className="text-[2rem] font-bold leading-[1.08] sm:text-5xl lg:text-[3.5rem]">
            Someone to wait in line, so you can get on with your day.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-ink-muted">
            Say what you need done and where. Eligible assistants send you quotes, and you choose
            who you prefer.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/requests/new" className={buttonClasses('primary', 'lg')}>
              Post a request
            </Link>
            <Link href="/assistants" className={buttonClasses('secondary', 'lg')}>
              Browse assistants
            </Link>
          </div>
          <p className="mt-3 text-sm text-ink-muted">
            Free to post. You choose from the quotes you receive.
          </p>
        </div>

        <section aria-labelledby="how-heading" className="rounded-3xl bg-canvas p-6 sm:p-7">
          <h2 id="how-heading" className="text-lg font-bold">
            How it works
          </h2>
          <ol className="mt-4">
            {STEPS.map(([title, body], i) => (
              <li key={title} className="relative flex gap-4 pb-6 last:pb-0">
                {i < STEPS.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="absolute left-[1.2rem] top-10 bottom-0 w-0.5 bg-disabled"
                  />
                ) : null}
                <span
                  aria-hidden="true"
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold ${i === 0 ? 'bg-accent' : 'border-2 border-brand-600 bg-surface'}`}
                >
                  {i + 1}
                </span>
                <div>
                  <p className="text-lg font-bold">{title}</p>
                  <p className="text-ink-muted">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6" aria-labelledby="tasks-heading">
        <h2 id="tasks-heading" className="text-3xl font-bold">
          What do you need help with?
        </h2>
        <p className="mt-1 text-ink-muted">
          Start with a type of place. You can post even if your venue isn’t listed.
        </p>
        <div className="mt-5">
          {categories.status !== 'ok' ? (
            <UnavailableState what="the categories" />
          ) : categoryList.length === 0 ? (
            <EmptyState title="Types of place are on the way">
              We haven’t published any yet. Please check back soon.
            </EmptyState>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {categoryList.map((category) => (
                <li key={category.id}>
                  <CategoryLink category={category} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="bg-canvas">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold">Know what has been checked</h2>
            <p className="mt-2 text-ink-muted">
              Every listed assistant has a verified email, has passed a manual identity review by
              Qyou, and was approved by the Qyou team. Qyou doesn’t show ratings or job counts.
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-bold">Know what can be delegated</h2>
            <p className="mt-2 text-ink-muted">
              Some tasks need your authorization. Others need you in person and can’t be requested.
              You see which before you post.
            </p>
            {categoryList.length > 0 ? (
              <p className="mt-3">
                <Link
                  href={`/categories/${categoryList[0]!.slug}`}
                  className="inline-flex min-h-11 items-center font-semibold text-brand-600 underline underline-offset-2"
                >
                  See an example of the rules
                </Link>
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[2fr_1fr]">
        <section aria-labelledby="places-heading">
          <h2 id="places-heading" className="text-xl font-bold">
            Looking for a particular place?
          </h2>
          <p className="mt-1 mb-4 text-ink-muted">
            Places are added city by city. If yours isn’t listed, post a request with just the city.
          </p>
          <SearchForm cities={cityList} categories={categoryList} variant="compact" />
        </section>
        <section aria-labelledby="assist-heading" className="rounded-card border border-line p-6">
          <h2 id="assist-heading" className="text-xl font-bold">
            Become an assistant
          </h2>
          <p className="mt-1 text-ink-muted">
            Create a profile, choose where you work and apply for review.
          </p>
          <p className="mt-3">
            <Link href="/assistant" className={buttonClasses('secondary', 'sm')}>
              Start an application
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
