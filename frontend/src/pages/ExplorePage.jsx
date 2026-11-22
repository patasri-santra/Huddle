import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarPlus, CloudOff, LayoutGrid, Map as MapIcon, MapPin, SearchX } from "lucide-react";
import ActivitiesMap from "../components/activities/ActivitiesMap";
import ActivityCard from "../components/activities/ActivityCard";
import ActivityCardSkeleton from "../components/activities/ActivityCardSkeleton";
import ExploreFilters from "../components/activities/ExploreFilters";
import Button from "../components/common/Button";
import EmptyState from "../components/common/EmptyState";
import Pagination from "../components/common/Pagination";
import useDebounce from "../hooks/useDebounce";
import useFetch from "../hooks/useFetch";
import useGeolocation from "../hooks/useGeolocation";
import { getActivities } from "../services/activityService";
import { CATEGORIES } from "../utils/categories";
import { getDayRange } from "../utils/formatDate";

const PAGE_SIZE = 12;
const MAP_LIMIT = 50; // the API's maximum page size
const gridClass = "grid gap-6 sm:grid-cols-2 lg:grid-cols-3";

const VIEWS = [
  { key: "list", label: "List", icon: LayoutGrid },
  { key: "map", label: "Map", icon: MapIcon },
];

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const geo = useGeolocation();
  const [radius, setRadius] = useState(10);
  const [manualPoint, setManualPoint] = useState(null); // search center chosen by clicking the map
  const [pickMode, setPickMode] = useState(false);

  // Read the URL, ignoring anything invalid (people can edit the address bar)
  const q = searchParams.get("q") || "";
  const rawCategory = searchParams.get("category");
  const category = CATEGORIES.some((c) => c.name === rawCategory) ? rawCategory : "";
  const sort = searchParams.get("sort") === "newest" ? "newest" : "upcoming";
  const dayRange = getDayRange(searchParams.get("date") || "");
  const date = dayRange ? searchParams.get("date") : "";
  const page = Math.max(parseInt(searchParams.get("page")) || 1, 1);
  const view = searchParams.get("view") === "map" ? "map" : "list";

  // Device location wins over a map-picked point
  const searchPoint = geo.coords || manualPoint;

  const [searchText, setSearchText] = useState(q);
  const debouncedSearch = useDebounce(searchText, 400);

  // Empty values remove the param; any change except `page` sends you back to page 1
  const updateParams = (changes) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
        if (!("page" in changes)) next.delete("page");
        return next;
      },
      { replace: true }
    );
  };

  useEffect(() => {
    const trimmed = debouncedSearch.trim();
    if (trimmed !== q) updateParams({ q: trimmed });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const { data, loading, error, reload } = useFetch(
    () =>
      getActivities({
        q: q || undefined,
        category: category || undefined,
        sort,
        page: view === "map" ? 1 : page,
        limit: view === "map" ? MAP_LIMIT : PAGE_SIZE,
        from: dayRange?.from,
        to: dayRange?.to,
        ...(searchPoint && { lat: searchPoint.lat, lng: searchPoint.lng, radius }),
      }),
    [q, category, sort, page, date, searchPoint, radius, view]
  );

  const hasFilters = Boolean(q || category || date || searchPoint);

  const clearNear = () => {
    geo.clear();
    setManualPoint(null);
  };

  const clearAll = () => {
    setSearchText("");
    clearNear();
    setPickMode(false);
    setSearchParams(view === "map" ? { view: "map" } : {}, { replace: true });
  };

  const handlePick = (point) => {
    geo.clear(); // so the picked point isn't overridden by an older device location
    setManualPoint(point);
    setPickMode(false);
  };

  const changePage = (nextPage) => {
    updateParams({ page: nextPage > 1 ? String(nextPage) : "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const errorState = (
    <EmptyState icon={CloudOff} title="Couldn't load activities" message={error}>
      <Button variant="outline" onClick={reload}>Try again</Button>
    </EmptyState>
  );

  let content;
  if (view === "map") {
    if (error) {
      content = errorState;
    } else {
      const shown = data?.activities.length ?? 0;
      let status = "Loading activities...";
      if (data) {
        status =
          shown === 0
            ? "No activities match your filters."
            : `${shown} ${shown === 1 ? "activity" : "activities"} on the map${
                data.total > shown ? ` (first ${shown} of ${data.total}, narrow your filters to see the rest)` : ""
              }`;
      }

      content = (
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink/70" aria-live="polite">
              {status}
            </p>
            <Button variant="outline" onClick={() => setPickMode((on) => !on)}>
              <MapPin size={16} />
              {pickMode ? "Cancel" : searchPoint ? "Move search point" : "Pick a search point"}
            </Button>
          </div>

          {pickMode && (
            <p role="status" className="mb-3 rounded-2xl bg-peach px-4 py-2 text-sm font-semibold">
              Click the map to set the center of your search.
            </p>
          )}
          {geo.error && !searchPoint && !pickMode && (
            <p className="mb-3 text-sm text-ink/70">Can't use your location? Pick a search point on the map instead.</p>
          )}

          <div className={`transition-opacity ${loading ? "opacity-70" : ""}`}>
            <ActivitiesMap
              activities={data?.activities ?? []}
              center={searchPoint}
              radiusKm={radius}
              pickMode={pickMode}
              onPick={handlePick}
            />
          </div>
        </div>
      );
    }
  } else if (loading && !data) {
    content = (
      <div className={gridClass}>
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <ActivityCardSkeleton key={n} />
        ))}
      </div>
    );
  } else if (error) {
    content = errorState;
  } else if (data.activities.length === 0) {
    content = hasFilters ? (
      <EmptyState
        icon={SearchX}
        title="No activities match your filters"
        message="Try a different search, a wider distance, or clear your filters."
      >
        <Button variant="outline" onClick={clearAll}>Clear filters</Button>
      </EmptyState>
    ) : (
      <EmptyState
        icon={CalendarPlus}
        title="No upcoming activities yet"
        message="Be the first to host one and get your crew together."
      >
        <Button to="/create-activity">Create an Activity</Button>
      </EmptyState>
    );
  } else {
    content = (
      <>
        <p className="mb-4 text-sm text-ink/70" aria-live="polite">
          {data.total} {data.total === 1 ? "activity" : "activities"} found
        </p>
        {/* While a new page of results loads, keep the old cards visible but dimmed */}
        <div className={`${gridClass} transition-opacity ${loading ? "opacity-60" : ""}`}>
          {data.activities.map((activity) => (
            <ActivityCard key={activity._id} activity={activity} />
          ))}
        </div>
        <Pagination page={data.page} pages={data.pages} onChange={changePage} />
      </>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Explore activities</h1>
          <p className="mt-2 text-ink/70">Find something to do and people to do it with.</p>
        </div>

        <div role="group" aria-label="Choose view" className="inline-flex rounded-full border border-gray-200 bg-white p-1">
          {VIEWS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              onClick={() => updateParams({ view: key === "map" ? "map" : "" })}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-primary/50 ${
                view === key ? "bg-primary text-white" : "text-ink/70 hover:text-ink"
              }`}
            >
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <ExploreFilters
          searchText={searchText}
          onSearchChange={setSearchText}
          category={category}
          onCategoryChange={(name) => updateParams({ category: name })}
          date={date}
          onDateChange={(value) => updateParams({ date: value })}
          sort={sort}
          onSortChange={(value) => updateParams({ sort: value === "upcoming" ? "" : value })}
          geo={{
            coords: searchPoint,
            locating: geo.locating,
            error: geo.error,
            request: geo.request,
            clear: clearNear,
          }}
          radius={radius}
          onRadiusChange={setRadius}
          hasFilters={hasFilters}
          onClearAll={clearAll}
        />
      </div>

      <div className="mt-8">{content}</div>
    </div>
  );
}