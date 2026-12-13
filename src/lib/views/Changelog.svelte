<script lang="ts">
  import { changeLabels, releases, type ChangeKind } from '../data/changelog.ts';

  const badge: Record<ChangeKind, string> = {
    added: 'badge-success',
    improved: 'badge-info',
    fixed: 'badge-warning',
    removed: 'badge-error',
  };

  function formatDate(iso: string): string {
    return new Date(`${iso}T12:00:00`).toLocaleDateString('en', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
</script>

<div class="flex flex-wrap items-end justify-between gap-4">
  <div>
    <p class="font-mono text-[10px] uppercase tracking-[0.18em] text-base-content/55">Release notes</p>
    <h1 class="mt-2 font-display text-4xl font-semibold tracking-tight lg:text-5xl">
      What's new in <em class="text-primary not-italic">Hopnote.</em>
    </h1>
    <p class="mt-3 max-w-2xl text-sm leading-relaxed text-base-content/60">
      Every pour we've added, fixed or polished. Newest release first.
    </p>
  </div>
  <a class="btn btn-ghost btn-sm" href="/">Back to the tasting room</a>
</div>

<div class="mt-8 grid gap-8 lg:grid-cols-[180px_minmax(0,1fr)]">
  <aside class="hidden self-start lg:sticky lg:top-20 lg:block">
    <p class="mb-2 px-2 font-mono text-[9px] uppercase tracking-[0.16em] text-base-content/55">Releases</p>
    <ul class="flex w-full flex-col gap-1 p-0">
      {#each releases as release}
        <li>
          <a
            class="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold text-base-content/60 hover:bg-base-content/5 hover:text-base-content"
            href={`#v${release.version}`}
          >
            v{release.version}
            <span class="font-mono text-[9px] text-base-content/50">{release.date.slice(0, 7)}</span>
          </a>
        </li>
      {/each}
    </ul>
  </aside>

  <div class="flex min-w-0 flex-col gap-5">
    {#each releases as release}
      <article id={`v${release.version}`} class="card scroll-mt-20 border border-base-content/10 bg-base-200">
        <div class="card-body gap-4 p-5 lg:p-6">
          <header class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span class="badge badge-primary font-mono text-[10px]">v{release.version}</span>
                <span class="font-mono text-[10px] uppercase tracking-[0.12em] text-base-content/50"
                  >{formatDate(release.date)}</span
                >
              </div>
              <h2 class="mt-2 font-display text-xl font-semibold tracking-tight">{release.title}</h2>
              <p class="mt-1 text-sm text-base-content/60">{release.summary}</p>
            </div>
            <span class="badge badge-ghost badge-sm">{release.changes.length} changes</span>
          </header>

          <ul class="flex flex-col gap-2">
            {#each release.changes as change}
              <li class="flex items-start gap-3 rounded-lg bg-base-100/60 px-3 py-2">
                <span class={`badge badge-sm mt-0.5 font-mono text-[9px] uppercase ${badge[change.kind]}`}
                  >{changeLabels[change.kind]}</span
                >
                <span class="text-sm leading-relaxed text-base-content/80">{change.text}</span>
              </li>
            {/each}
          </ul>
        </div>
      </article>
    {/each}
  </div>
</div>
