import { useMemo, useState } from "react";
import { Calendar, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useEvents } from "@/hooks/useEvents";
import { filterEvents, pickFeaturedEvent } from "@/lib/eventFilters";
import ScreenTitle from "@/components/ScreenTitle";
import EventFilters from "@/components/events/EventFilters";
import FeaturedEvent from "@/components/events/FeaturedEvent";
import EventCard from "@/components/events/EventCard";

const Events = ({ embedded = false }: { embedded?: boolean }) => {
  const { user } = useAuth();
  const { events, enrolledIds, loading, userCity, userCoords, locationLoading, requestLocation, join } = useEvents(user);
  const [activeTab, setActiveTab] = useState("Proximos");
  const [selectedDistance, setSelectedDistance] = useState("Todos");
  const [selectedRadius, setSelectedRadius] = useState(50);

  const userInitials = user?.displayName?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "U";
  const askLocation = () => requestLocation(() => setActiveTab("Perto"));

  const filteredEvents = useMemo(
    () => filterEvents(events, { tab: activeTab, enrolledIds, distance: selectedDistance, radiusKm: selectedRadius, coords: userCoords }),
    [events, activeTab, enrolledIds, selectedDistance, selectedRadius, userCoords]
  );

  const featuredEvent = useMemo(() => pickFeaturedEvent(events), [events]);

  if (loading) {
    return (
      <div className={`${embedded ? "min-h-[280px]" : "app-shell"} flex flex-col items-center justify-center gap-4`}>
        <Loader2 className="animate-spin text-purple-500" size={40} />
        <p className="text-[10px] font-black text-muted-foreground tracking-[0.2em] uppercase">Buscando Corridas...</p>
      </div>
    );
  }

  return (
    <div className={`${embedded ? "min-h-0 pb-4" : "app-shell pb-24 safe-top"}`}>
      {!embedded && (
        <header className="bg-card border-b border-border px-6 py-4 flex items-center justify-between sticky top-0 z-40">
          <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center border border-input overflow-hidden">
            {user?.photoURL ? (
              <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <span className="text-xs font-bold text-purple-500">{userInitials}</span>
            )}
          </div>

          <ScreenTitle title="Eventos" />

          <button className="w-10 h-10 rounded-full bg-card flex items-center justify-center border border-border text-muted-foreground" aria-label="Ver calendário de eventos">
            <Calendar size={18} />
          </button>
        </header>
      )}

      <EventFilters
        embedded={embedded}
        activeTab={activeTab}
        onTab={(tab) => {
          // "Perto" sem localização pede a localização primeiro.
          if (tab === "Perto" && !userCoords) {
            askLocation();
            return;
          }
          setActiveTab(tab);
        }}
        hasLocation={!!userCoords}
        locationLoading={locationLoading}
        onRequestLocation={askLocation}
        count={filteredEvents.length}
        distance={selectedDistance}
        onDistance={setSelectedDistance}
        radiusKm={selectedRadius}
        onRadius={setSelectedRadius}
      />

      {featuredEvent && <FeaturedEvent event={featuredEvent} embedded={embedded} />}

      <section className={`${embedded ? "mt-8 px-0 pb-2" : "mt-12 px-6 pb-10"} space-y-8`}>
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-display font-black text-sm tracking-tighter uppercase">Todas as Corridas</h3>
          <span className="text-[10px] font-black text-muted-foreground tracking-widest">{filteredEvents.length} DISPONIVEIS</span>
        </div>

        {!filteredEvents.length ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
            <Calendar size={48} className="text-muted-foreground/50" />
            <p className="font-black text-muted-foreground/70 uppercase tracking-widest text-xs">
              Nenhum evento encontrado nesta categoria
            </p>
          </div>
        ) : (
          filteredEvents.map((event, i) => (
            <EventCard
              key={event.id}
              event={event}
              index={i}
              enrolled={enrolledIds.includes(event.id)}
              userCity={userCity}
              onJoin={() => join(event)}
            />
          ))
        )}
      </section>
    </div>
  );
};

export default Events;
