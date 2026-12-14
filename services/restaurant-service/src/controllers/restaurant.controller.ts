import {
  createRestaurantService,
  getMyRestaurantsService,
  getRestaurantService,
  updateRestaurantService,
  deleteRestaurantService,
} from "../services/restaurant.service";

export const createRestaurantController = async (req: any, res: any) => {
  console.log("CREATE RESTAURANT CONTROLLER HIT");
  console.log("USER:", req.user);
  console.log("BODY:", req.body);

  try {
    const { name, address } = req.body;
    const ownerId = req.user.userId;

    console.log("OWNER ID:", ownerId);

    const restaurant = await createRestaurantService(
      name,
      address,
      ownerId
    );

    console.log("RESTAURANT CREATED:", restaurant);

    res.status(201).json(restaurant);
  } catch (error) {
    console.error("CREATE RESTAURANT ERROR:", error);

    res.status(500).json({
      message: "Failed to create restaurant",
    });
  }
};

export const getMyRestaurantsController = async (req: any, res: any) => {
  try {
    const ownerId = req.user!.userId;

    const restaurants = await getMyRestaurantsService(ownerId);

    res.json(restaurants);
  } catch (error) {
    console.error("Error fetching my restaurants:", error);
    res.status(500).json({ message: "Failed to get restaurants" });
  }
};

export const getRestaurantController = async (req: any, res: any) => {
  try {
    const id = Number(req.params.id);

    const restaurant = await getRestaurantService(id);

    if (!restaurant) {
      return res.status(404).json({
        message: "Restaurant not found",
      });
    }

    res.json(restaurant);
  } catch (error) {
    res.status(500).json({ message: "Failed to get restaurant" });
  }
};

export const updateRestaurantController = async (req: any, res: any) => {
  try {
    const id = Number(req.params.id);
    const { name, address } = req.body;

    const restaurant = await updateRestaurantService(
      id,
      name,
      address
    );

    res.json(restaurant);
  } catch (error) {
    res.status(500).json({ message: "Failed to update restaurant" });
  }
};

export const deleteRestaurantController = async (req: any, res: any) => {
  try {
    const id = Number(req.params.id);

    await deleteRestaurantService(id);

    res.json({
      message: "Restaurant deleted successfully",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to delete restaurant" });
  }
};