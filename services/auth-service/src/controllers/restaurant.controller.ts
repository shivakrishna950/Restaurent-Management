import { Request, Response } from "express";
import {
  createRestaurant,
  getRestaurantsByOwner,
  getRestaurantById,
  updateRestaurant,
  deleteRestaurant,
} from "../repositories/restaurant.repository.ts";

export const create = async (req: Request, res: Response) => {
  try {
    const { name, address } = req.body;

    if (!name || !address) {
      return res.status(400).json({
        message: "Name and address are required",
      });
    }

    const ownerId = req.user!.userId;

    const restaurant = await createRestaurant(
      name,
      address,
      ownerId
    );

    return res.status(201).json({
      message: "Restaurant created successfully",
      restaurant,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const getMyRestaurants = async (
  req: Request,
  res: Response
) => {
  try {
    const ownerId = req.user!.userId;

    const restaurants = await getRestaurantsByOwner(ownerId);

    return res.status(200).json({
      restaurants,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const getOne = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const restaurant = await getRestaurantById(id);

    if (!restaurant) {
      return res.status(404).json({
        message: "Restaurant not found",
      });
    }

    return res.status(200).json({
      restaurant,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const update = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);
    const { name, address } = req.body;

    const restaurant = await getRestaurantById(id);

    if (!restaurant) {
      return res.status(404).json({
        message: "Restaurant not found",
      });
    }

    if (restaurant.ownerId !== req.user!.userId) {
      return res.status(403).json({
        message: "You are not the owner",
      });
    }

    const updatedRestaurant = await updateRestaurant(
      id,
      name,
      address
    );

    return res.status(200).json({
      message: "Restaurant updated successfully",
      restaurant: updatedRestaurant,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const remove = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const restaurant = await getRestaurantById(id);

    if (!restaurant) {
      return res.status(404).json({
        message: "Restaurant not found",
      });
    }

    if (restaurant.ownerId !== req.user!.userId) {
      return res.status(403).json({
        message: "You are not the owner",
      });
    }

    await deleteRestaurant(id);

    return res.status(200).json({
      message: "Restaurant deleted successfully",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};