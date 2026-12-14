
import {
  createMenuItem,
  getMenuItemsByRestaurant,
  getMenuItemById,
  updateMenuItem,
  deleteMenuItem,
  prisma,
} from "../repositories/menuItem.repository";

export const createMenuItemService = async (
  name: string,
  description: string | null,
  price: number,
  restaurantId: number
) => {
  // Save the menu item and outbox event atomically.
  const menuItem = await prisma.$transaction(async (tx) => {
    const createdItem = await tx.menuItems.create({
      data: {
        name,
        description,
        price,
        restaurantId,
      },
    });

    await tx.outboxEvent.create({
      data: {
        eventType: "menu-item-created",
        payload: {
          menuItemId: createdItem.id,
          restaurantId: createdItem.restaurantId,
          menuItemName: createdItem.name,
        },
      },
    });

    return createdItem;
  });

  return menuItem;
};

export const getMenuItemsByRestaurantService = async (
  restaurantId: number
) => {
  return getMenuItemsByRestaurant(restaurantId);
};

export const getMenuItemByIdService = async (id: number) => {
  return getMenuItemById(id);
};

export const updateMenuItemService = async (
  id: number,
  name: string,
  description: string | null,
  price: number,
  available: boolean
) => {
  return updateMenuItem(id, name, description, price, available);
};

export const deleteMenuItemService = async (id: number) => {
  return deleteMenuItem(id);
};

