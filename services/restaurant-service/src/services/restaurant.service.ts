import {
  createRestaurant,
  getRestaurantsByOwner,
  getRestaurantById,
  updateRestaurant,
  deleteRestaurant,
} from "../repositories/restaurant.repository";

export const createRestaurantService = async (
  name: string,
  address: string,
  ownerId: number
) => {
  return await createRestaurant(name, address, ownerId);
};

export const getMyRestaurantsService = async (ownerId: number) => {
  return await getRestaurantsByOwner(ownerId);
};

export const getRestaurantService = async (id: number) => {
  return await getRestaurantById(id);
};

export const updateRestaurantService = async (
  id: number,
  name: string,
  address: string
) => {
  return await updateRestaurant(id, name, address);
};

export const deleteRestaurantService = async (id: number) => {
  return await deleteRestaurant(id);
};