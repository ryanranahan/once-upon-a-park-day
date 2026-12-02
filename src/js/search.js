const DROPDOWN_LIMIT = 6;
const PAGE_LIMIT = 20;

let pagefindPromise;

function getPagefind() {
  if (!pagefindPromise) {
    pagefindPromise = import("/pagefind/pagefind.js").then(async (pf) => {
      if (typeof pf.options === "function") {
        await pf.options({ excerptLength: 30 });
      }
      if (typeof pf.init === "function") {
        await pf.init();
      }
      return pf;
    });
  }
  return pagefindPromise;
}

function escapeText(value) {
  return String(value || "");
}

function setSafeExcerpt(el, html) {
  el.textContent = "";
  const tpl = document.createElement("template");
  tpl.innerHTML = html || "";
  const walk = (node, target) => {
    node.childNodes.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        target.appendChild(document.createTextNode(child.textContent));
      } else if (child.nodeName === "MARK") {
        const mark = document.createElement("mark");
        walk(child, mark);
        target.appendChild(mark);
      } else {
        walk(child, target);
      }
    });
  };
  walk(tpl.content, el);
}

function cleanUrl(url) {
  if (!url) return "/";
  try {
    const parsed = new URL(url, window.location.origin);
    parsed.pathname = parsed.pathname.replace(/\/index\.html$/, "/");
    return parsed.pathname + parsed.search + parsed.hash;
  } catch {
    return url.replace(/\/index\.html$/, "/");
  }
}

function resultTitle(item) {
  return (item.meta && item.meta.title) || item.url || "Untitled";
}

function renderHits(container, items, query, opts) {
  container.replaceChildren();
  const { showMore, emptyLabel } = opts;

  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "search-empty";
    empty.textContent = emptyLabel || `No matching guides or posts for “${query}”.`;
    container.appendChild(empty);
    return;
  }

  items.forEach((item, index) => {
    const link = document.createElement("a");
    link.className = "search-hit";
    link.href = cleanUrl(item.url);
    link.id = `${container.id}-opt-${index}`;
    link.setAttribute("role", "option");
    link.setAttribute("aria-selected", "false");

    const title = document.createElement("span");
    title.className = "search-hit-title";
    title.textContent = escapeText(resultTitle(item));
    link.appendChild(title);

    if (item.excerpt) {
      const excerpt = document.createElement("span");
      excerpt.className = "search-hit-excerpt";
      setSafeExcerpt(excerpt, item.excerpt);
      link.appendChild(excerpt);
    }

    container.appendChild(link);
  });

  if (showMore && query) {
    const more = document.createElement("a");
    more.className = "search-more";
    more.href = `/search/?q=${encodeURIComponent(query)}`;
    more.textContent = "View all results";
    container.appendChild(more);
  }
}

async function runSearch(query, limit) {
  const term = query.trim();
  if (!term) return { term, items: [], total: 0 };
  const pf = await getPagefind();
  const search = await pf.search(term);
  const total = (search && search.results && search.results.length) || 0;
  const slice = total ? search.results.slice(0, limit) : [];
  const items = await Promise.all(slice.map((result) => result.data()));
  return { term, items, total };
}

function currentHits(container) {
  return Array.from(container.querySelectorAll(".search-hit"));
}

function setActive(input, container, nextIndex) {
  const hits = currentHits(container);
  hits.forEach((hit) => {
    hit.classList.remove("is-active");
    hit.setAttribute("aria-selected", "false");
  });
  if (nextIndex == null || !hits[nextIndex]) {
    input.removeAttribute("aria-activedescendant");
    input.dataset.activeIndex = "";
    return;
  }
  const hit = hits[nextIndex];
  hit.classList.add("is-active");
  hit.setAttribute("aria-selected", "true");
  input.setAttribute("aria-activedescendant", hit.id);
  input.dataset.activeIndex = String(nextIndex);
  hit.scrollIntoView({ block: "nearest" });
}

function closeDropdown(input, container) {
  container.hidden = true;
  container.replaceChildren();
  input.setAttribute("aria-expanded", "false");
  setActive(input, container, null);
}

function bindDropdown(form) {
  const input = form.querySelector('input[name="q"]');
  const container = form.querySelector(".search-results");
  if (!input || !container) return;

  let requestId = 0;
  let debounceTimer;

  const update = async () => {
    const query = input.value.trim();
    if (!query) {
      closeDropdown(input, container);
      return;
    }
    const id = ++requestId;
    try {
      const { items, total, term } = await runSearch(query, DROPDOWN_LIMIT);
      if (id !== requestId || input.value.trim() !== term) return;
      container.hidden = false;
      input.setAttribute("aria-expanded", "true");
      renderHits(container, items, term, {
        showMore: total > items.length,
        emptyLabel: `No matching guides or posts for “${term}”.`,
      });
      setActive(input, container, null);
    } catch (err) {
      if (id !== requestId) return;
      container.hidden = false;
      input.setAttribute("aria-expanded", "true");
      container.replaceChildren();
      const empty = document.createElement("p");
      empty.className = "search-empty";
      empty.textContent = "Search could not load. Try the search page, or browse the guides.";
      container.appendChild(empty);
    }
  };

  input.addEventListener("input", () => {
    const query = input.value.trim();
    getPagefind().then((pf) => {
      if (query && typeof pf.preload === "function") pf.preload(query);
    });
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(update, 200);
  });

  input.addEventListener("keydown", (event) => {
    const hits = currentHits(container);
    const open = !container.hidden;
    const active = input.dataset.activeIndex === "" ? -1 : Number(input.dataset.activeIndex);

    if (event.key === "ArrowDown" && open && hits.length) {
      event.preventDefault();
      const next = active < hits.length - 1 ? active + 1 : 0;
      setActive(input, container, next);
    } else if (event.key === "ArrowUp" && open && hits.length) {
      event.preventDefault();
      const next = active <= 0 ? hits.length - 1 : active - 1;
      setActive(input, container, next);
    } else if (event.key === "Enter" && open && active >= 0 && hits[active]) {
      event.preventDefault();
      window.location.href = hits[active].href;
    } else if (event.key === "Escape") {
      if (open) {
        event.preventDefault();
        closeDropdown(input, container);
      }
    }
  });

  document.addEventListener("click", (event) => {
    if (!form.contains(event.target)) closeDropdown(input, container);
  });

  form.addEventListener("submit", () => {
    closeDropdown(input, container);
  });

  if (input.value.trim()) update();
}

function bindSearchPage(form) {
  const input = form.querySelector('input[name="q"]');
  const results = document.getElementById("search-page-results");
  const status = document.getElementById("search-status");
  if (!input || !results) return;

  const params = new URLSearchParams(window.location.search);
  const initial = params.get("q") || "";
  if (initial && !input.value) input.value = initial;

  let requestId = 0;
  let debounceTimer;

  const render = async (query, updateUrl) => {
    const term = query.trim();
    if (updateUrl) {
      const url = term ? `/search/?q=${encodeURIComponent(term)}` : "/search/";
      if (`${window.location.pathname}${window.location.search}` !== url) {
        history.replaceState(null, "", url);
      }
    }
    if (!term) {
      results.replaceChildren();
      if (status) {
        status.hidden = false;
        status.textContent = "Type a resort, ship, or question to search the guides.";
      }
      return;
    }
    if (status) {
      status.hidden = false;
      status.textContent = "Searching…";
    }
    const id = ++requestId;
    try {
      const { items, total } = await runSearch(term, PAGE_LIMIT);
      if (id !== requestId) return;
      results.setAttribute("role", "listbox");
      results.setAttribute("aria-label", "Search results");
      renderHits(results, items, term, { showMore: false });
      if (status) {
        if (!total) {
          status.textContent = `No matching guides or posts for “${term}”.`;
        } else if (total > items.length) {
          status.textContent = `Showing ${items.length} of ${total} results for “${term}”.`;
        } else {
          status.textContent = `${total} result${total === 1 ? "" : "s"} for “${term}”.`;
        }
      }
    } catch (err) {
      if (id !== requestId) return;
      results.replaceChildren();
      if (status) {
        status.textContent = "Search could not load. You can browse the resort guides or the blog instead.";
      }
    }
  };

  render(input.value, false);

  input.addEventListener("input", () => {
    const query = input.value.trim();
    getPagefind().then((pf) => {
      if (query && typeof pf.preload === "function") pf.preload(query);
    });
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => render(input.value, true), 200);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearTimeout(debounceTimer);
    render(input.value, true);
  });
}

export function initSearch() {
  if (initSearch.bound) return;
  initSearch.bound = true;
  document.querySelectorAll('[data-search="dropdown"]').forEach(bindDropdown);
  const pageForm = document.querySelector('[data-search="page"]');
  if (pageForm) bindSearchPage(pageForm);
}
