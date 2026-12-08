import { useQuery } from '@tanstack/react-query';
import {
  fetchPublicRoomById,
  fetchPublicRooms,
  fetchPublicSiteData
} from '../services/publicApi';

export const useSiteData = () =>
  useQuery({
    queryKey: ['public-site-data'],
    queryFn: fetchPublicSiteData,
    staleTime: 5 * 60 * 1000
  });

export const usePublicRooms = () =>
  useQuery({
    queryKey: ['public-rooms'],
    queryFn: fetchPublicRooms,
    staleTime: 60 * 1000
  });

export const usePublicRoom = (id) =>
  useQuery({
    queryKey: ['public-room', id],
    queryFn: () => fetchPublicRoomById(id),
    enabled: Boolean(id)
  });
