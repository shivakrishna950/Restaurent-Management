import { PrismaClient } from "../generated/prisma/client";

export const prisma = new PrismaClient();

export const createRestaurant = async (
  name: string,
  address: string,
  ownerId: number
) => {
  return prisma.restaurant.create({
    data: {
      name,
      address,
      ownerId,
    },
  });
};

export const getRestaurantsByOwner = async (ownerId: number) => {
  return prisma.restaurant.findMany({
    where: {
      ownerId,
    },
  });
};

export const getRestaurantById = async (id: number) => {
  return prisma.restaurant.findUnique({
    where: {
      id,
    },
  });
};

export const updateRestaurant = async (
  id: number,
  name: string,
  address: string
) => {
  return prisma.restaurant.update({
    where: {
      id,
    },
    data: {
      name,
      address,
    },
  });
};

export const deleteRestaurant = async (id: number) => {
  return prisma.restaurant.delete({
    where: {
      id,
    },
  });
};