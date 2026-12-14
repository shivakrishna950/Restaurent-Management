import {
  createMenuItemService,
  getMenuItemsByRestaurantService,
  getMenuItemByIdService,
  updateMenuItemService,
  deleteMenuItemService,
} from "../services/menuItem.service";

export const createMenuItemController = async (req: any, res: any) => {
  try {
    const { name, description, price, restaurantId } = req.body;

    const menuItem = await createMenuItemService(
      name,
      description ?? null,
      Number(price),
      Number(restaurantId)
    );

    return res.status(201).json(menuItem);
  } catch (error) {
    console.error("CREATE MENU ITEM ERROR:", error);
    return res.status(500).json({ message: "Failed to create menu item" });
  }
};

export const getMenuItemsController = async (req: any, res: any) => {
  try {
    const restaurantId = Number(req.params.restaurantId);

    const menuItems = await getMenuItemsByRestaurantService(restaurantId);

    return res.json(menuItems);
  } catch (error) {
    console.error("GET MENU ITEMS ERROR:", error);
    return res.status(500).json({ message: "Failed to get menu items" });
  }
};

export const getMenuItemController = async (req: any, res: any) => {
  try {
    const id = Number(req.params.id);
    const menuItem = await getMenuItemByIdService(id);

    if (!menuItem) {
      return res.status(404).json({ message: "Menu item not found" });
    }

    return res.json(menuItem);
  } catch (error) {
    console.error("GET MENU ITEM ERROR:", error);
    return res.status(500).json({ message: "Failed to get menu item" });
  }
};

export const updateMenuItemController = async (req: any, res: any) => {
  try {
    const id = Number(req.params.id);
    const { name, description, price, available } = req.body;

    const menuItem = await updateMenuItemService(
      id,
      name,
      description ?? null,
      Number(price),
      Boolean(available)
    );

    return res.json(menuItem);
  } catch (error) {
    console.error("UPDATE MENU ITEM ERROR:", error);
    return res.status(500).json({ message: "Failed to update menu item" });
  }
};

export const deleteMenuItemController = async (req: any, res: any) => {
  try {
    const id = Number(req.params.id);

    await deleteMenuItemService(id);

    return res.json({ message: "Menu item deleted successfully" });
  } catch (error) {
    console.error("DELETE MENU ITEM ERROR:", error);
    return res.status(500).json({ message: "Failed to delete menu item" });
  }
};