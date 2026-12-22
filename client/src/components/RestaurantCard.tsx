import React from 'react';
import { Star, Plus, Flame } from 'lucide-react';
import type { Restaurant } from '../types';
import { FoodImage } from './FoodImage';

interface RestaurantCardProps {
  restaurant: Restaurant;
  onStartGroup: (restaurantId: string) => void;
}

export const RestaurantCard: React.FC<RestaurantCardProps> = ({ restaurant, onStartGroup }) => {
  return (
    <div
      onClick={() => onStartGroup(restaurant.id)}
      className="swiggy-card frost-card cursor-pointer rounded-3xl overflow-hidden flex flex-col"
    >
      <div className="relative h-36 overflow-hidden">
        <FoodImage
          src={restaurant.image_url}
          alt={restaurant.name}
          emoji={restaurant.logo_emoji}
          className="w-full h-full hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between">
          <span className="text-white font-extrabold text-sm tracking-tight drop-shadow">
            {restaurant.offer_text}
          </span>
          {(restaurant.active_group_count || 0) > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FC8019] text-white px-2 py-0.5 text-[10px] font-extrabold shadow">
              <Flame className="w-3 h-3" /> {restaurant.active_group_count} live
            </span>
          )}
        </div>
      </div>
      <div className="p-3.5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-extrabold text-[#1C1C28] text-sm line-clamp-1">{restaurant.name}</h3>
          <span className="inline-flex items-center gap-0.5 rounded-lg bg-[#1BA672] text-white px-1.5 py-0.5 text-[11px] font-bold shrink-0">
            <Star className="w-3 h-3 fill-white" /> {restaurant.rating}
          </span>
        </div>
        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{restaurant.cuisine}</p>
        <div className="mt-auto pt-2.5 flex items-center justify-between text-[11px] font-semibold text-slate-600">
          <span>{restaurant.eta_mins} mins · {restaurant.distance_km} km</span>
          <span className="inline-flex items-center gap-1 text-[#FC8019] font-extrabold">
            <Plus className="w-3.5 h-3.5" /> Start Group
          </span>
        </div>
      </div>
    </div>
  );
};
