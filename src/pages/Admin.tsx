import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Trash2, Edit, Plus, ChefHat, ShoppingCart, Users, DollarSign, AlertTriangle, CheckCircle, Calendar, Phone, User, Clock, MapPin, Settings } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

type MenuItem = {
  id: string;
  name: string;
  description?: string;
  price: number;
  image?: string;
  category?: string;
  isVegetarian?: boolean;
  isSpicy?: boolean;
  isFeatured?: boolean;
  rating?: number;
  prepTime?: string;
};

type Order = {
  id: string;
  orderCode?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerAddress?: string;
  items: Array<{
    menuItemId: string;
    name: string;
    quantity: number;
    price: number;
  }>;
  totalAmount: number;
  status: "pending" | "preparing" | "ready" | "delivering" | "delivered" | "cancelled";
  orderType: "dine-in" | "takeaway" | "delivery";
  createdAt: string;
  notes?: string;
};

type Reservation = {
  id: string;
  tableId: string;
  customerName: string;
  customerPhone: string;
  partySize: number;
  startTime: string;
  endTime: string;
  status: "reserved" | "seated" | "completed" | "cancelled";
  notes?: string;
  createdAt: string;
};

const fetchMenu = async (): Promise<MenuItem[]> => {
  const res = await fetch("/api/menu");
  if (!res.ok) throw new Error("Failed to load menu");
  return res.json();
};

const fetchOrders = async (): Promise<Order[]> => {
  try {
    const res = await fetch("/api/orders");
    if (!res.ok) {
      console.warn("Orders API not available yet, using empty array");
      return [];
    }
    return res.json();
  } catch (error) {
    console.warn("Failed to fetch orders:", error);
    return [];
  }
};

const fetchFeaturedCount = async (): Promise<{ count: number }> => {
  try {
    const res = await fetch("/api/menu/featured/count");
    if (!res.ok) {
      console.warn("Featured count API not available, using 0");
      return { count: 0 };
    }
    return res.json();
  } catch (error) {
    console.warn("Failed to fetch featured count:", error);
    return { count: 0 };
  }
};

const fetchReservations = async (date: string): Promise<Reservation[]> => {
  try {
    const res = await fetch(`/api/reservations?date=${date}`);
    if (!res.ok) {
      console.warn("Reservations API not available yet, using empty array");
      return [];
    }
    return res.json();
  } catch (error) {
    console.warn("Failed to fetch reservations:", error);
    return [];
  }
};

const updateReservation = async ({ id, status }: { id: string; status: Reservation["status"] }) => {
  const res = await fetch(`/api/reservations/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error("Failed to update reservation");
  return res.json();
};

const createItem = async (payload: Partial<MenuItem>) => {
  const res = await fetch("/api/menu", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to create");
  return res.json();
};

const updateItem = async ({ id, ...payload }: Partial<MenuItem> & { id: string }) => {
  const res = await fetch(`/api/menu/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to update");
  return res.json();
};

const deleteItem = async (id: string) => {
  const res = await fetch(`/api/menu/${id}`, { method: "DELETE" });
  if (!res.ok && res.status !== 204) throw new Error("Failed to delete");
};

const updateOrderStatus = async ({ id, status }: { id: string; status: Order["status"] }) => {
  try {
    const res = await fetch(`/api/orders/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      console.warn("Failed to update order status");
      return null;
    }
    return res.json();
  } catch (error) {
    console.warn("Failed to update order status:", error);
    return null;
  }
};

type FormValues = {
  name: string;
  description?: string;
  price: string;
  image?: string;
  category?: string;
  isVegetarian?: string; // "yes" | "no"
  isSpicy?: string; // "yes" | "no"
  isFeatured?: string; // "yes" | "no"
  rating?: string;
  prepTime?: string;
};

type EditFormValues = FormValues & { id: string };

const AdminPage = () => {
  const queryClient = useQueryClient();
  const { data: menuItems = [] } = useQuery({ queryKey: ["menu"], queryFn: fetchMenu });
  const { data: orders = [] } = useQuery({ queryKey: ["orders"], queryFn: fetchOrders });
  const todayStr = new Date().toISOString().slice(0,10);
  const [reservationsDate, setReservationsDate] = useState<string>(todayStr);
  const { data: reservations = [] } = useQuery({ queryKey: ["reservations", reservationsDate], queryFn: () => fetchReservations(reservationsDate) });
  const { data: featuredCount = { count: 0 } } = useQuery({ 
    queryKey: ["featured-count"], 
    queryFn: fetchFeaturedCount 
  });
  const [settings, setSettings] = useState<{ openingTime: number; closingTime: number; intervalMinutes: number; defaultDuration: number }>({ openingTime: 12, closingTime: 22, intervalMinutes: 30, defaultDuration: 90 });
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/settings');
        if (res.ok) setSettings(await res.json());
      } catch {}
    })();
  }, []);
  const { register, handleSubmit, reset } = useForm<FormValues>();
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showFeaturedModal, setShowFeaturedModal] = useState(false);
  const { register: registerEdit, handleSubmit: handleSubmitEdit, reset: resetEdit, setValue } = useForm<EditFormValues>();

  const addMutation = useMutation({
    mutationFn: (payload: Partial<MenuItem>) => createItem(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["menu"] });
      queryClient.invalidateQueries({ queryKey: ["featured-count"] });
      reset();
      setShowAddModal(false);
      
      toast.success("Menu Item Added Successfully", {
        description: `${data.name} has been added to the menu.`,
        icon: <CheckCircle className="h-4 w-4" />,
        duration: 3000
      });
    },
    onError: (error) => {
      toast.error("Failed to Add Item", {
        description: error.message || "Something went wrong while adding the item.",
        icon: <AlertTriangle className="h-4 w-4" />,
        duration: 5000
      });
    }
  });

  const updateMutation = useMutation({
    mutationFn: (payload: Partial<MenuItem> & { id: string }) => updateItem(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["menu"] });
      queryClient.invalidateQueries({ queryKey: ["featured-count"] });
      setEditingItem(null);
      resetEdit();
      
      toast.success("Menu Item Updated Successfully", {
        description: `${data.name} has been updated.`,
        icon: <CheckCircle className="h-4 w-4" />,
        duration: 3000
      });
    },
    onError: (error) => {
      toast.error("Failed to Update Item", {
        description: error.message || "Something went wrong while updating the item.",
        icon: <AlertTriangle className="h-4 w-4" />,
        duration: 5000
      });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteItem(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["menu"] });
      queryClient.invalidateQueries({ queryKey: ["featured-count"] });
      
      toast.success("Menu Item Deleted Successfully", {
        description: "The item has been removed from the menu.",
        icon: <CheckCircle className="h-4 w-4" />,
        duration: 3000
      });
    },
    onError: (error) => {
      toast.error("Failed to Delete Item", {
        description: error.message || "Something went wrong while deleting the item.",
        icon: <AlertTriangle className="h-4 w-4" />,
        duration: 5000
      });
    }
  });

  const updateOrderMutation = useMutation({
    mutationFn: (payload: { id: string; status: Order["status"] }) => updateOrderStatus(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      
      if (data) {
        toast.success("Order Status Updated", {
          description: `Order #${data.id} status changed to ${data.status}.`,
          icon: <CheckCircle className="h-4 w-4" />,
          duration: 3000
        });
      }
    },
    onError: (error) => {
      toast.error("Failed to Update Order", {
        description: "Something went wrong while updating the order status.",
        icon: <AlertTriangle className="h-4 w-4" />,
        duration: 5000
      });
    }
  });

  const updateReservationMutation = useMutation({
    mutationFn: (payload: { id: string; status: Reservation["status"] }) => updateReservation(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reservations"] });
      toast.success("Reservation Updated", { duration: 2500 });
    },
    onError: () => {
      toast.error("Failed to update reservation");
    }
  });

  const onSubmit = (values: FormValues) => {
    // Check if trying to add featured item when we already have 3
    if (values.isFeatured === "yes" && featuredCount.count >= 3) {
      toast.error("Cannot Add Featured Item", {
        description: `Maximum 3 featured items allowed. You currently have ${featuredCount.count} featured items.`,
        icon: <AlertTriangle className="h-4 w-4" />,
        duration: 5000,
        action: {
          label: "View Featured Items",
          onClick: showFeaturedItems
        }
      });
      return;
    }

    const payload: Partial<MenuItem> = {
      name: values.name,
      description: values.description,
      price: Number(values.price),
      image: values.image || "/placeholder.svg",
      category: values.category || "General",
      isVegetarian: values.isVegetarian ? values.isVegetarian === "yes" : undefined,
      isSpicy: values.isSpicy ? values.isSpicy === "yes" : undefined,
      isFeatured: values.isFeatured ? values.isFeatured === "yes" : undefined,
      rating: values.rating ? Number(values.rating) : 4.8,
      prepTime: values.prepTime || "15-20 min",
    };
    addMutation.mutate(payload);
  };

  const onEditSubmit = (values: EditFormValues) => {
    // Check if trying to make item featured when we already have 3
    if (values.isFeatured === "yes" && featuredCount.count >= 3 && !editingItem?.isFeatured) {
      toast.error("Cannot Make Item Featured", {
        description: `Maximum 3 featured items allowed. You currently have ${featuredCount.count} featured items.`,
        icon: <AlertTriangle className="h-4 w-4" />,
        duration: 5000,
        action: {
          label: "View Featured Items",
          onClick: showFeaturedItems
        }
      });
      return;
    }

    const payload: Partial<MenuItem> = {
      name: values.name,
      description: values.description,
      price: Number(values.price),
      image: values.image || "/placeholder.svg",
      category: values.category || "General",
      isVegetarian: values.isVegetarian ? values.isVegetarian === "yes" : undefined,
      isSpicy: values.isSpicy ? values.isSpicy === "yes" : undefined,
      isFeatured: values.isFeatured ? values.isFeatured === "yes" : undefined,
      rating: values.rating ? Number(values.rating) : 4.8,
      prepTime: values.prepTime || "15-20 min",
    };
    updateMutation.mutate({ ...payload, id: values.id });
  };

  const startEditing = (item: MenuItem) => {
    setEditingItem(item);
    setValue("id", item.id);
    setValue("name", item.name);
    setValue("description", item.description || "");
    setValue("price", item.price.toString());
    setValue("image", item.image || "");
    setValue("category", item.category || "");
    setValue("isVegetarian", item.isVegetarian ? "yes" : "no");
    setValue("isSpicy", item.isSpicy ? "yes" : "no");
    setValue("isFeatured", item.isFeatured ? "yes" : "no");
    setValue("rating", item.rating?.toString() || "4.8");
    setValue("prepTime", item.prepTime || "");
  };

  const cancelEditing = () => {
    setEditingItem(null);
    resetEdit();
  };

  const closeAddModal = () => {
    setShowAddModal(false);
    reset();
  };

  const showFeaturedItems = () => {
    setShowFeaturedModal(true);
    // Close any other modals
    setShowAddModal(false);
    setEditingItem(null);
  };

  const getStatusColor = (status: Order["status"]) => {
    switch (status) {
      case "pending": return "bg-yellow-500";
      case "preparing": return "bg-blue-500";
      case "ready": return "bg-green-500";
      case "delivered": return "bg-gray-500";
      case "cancelled": return "bg-red-500";
      default: return "bg-gray-500";
    }
  };

  const getStatusText = (status: Order["status"]) => {
    switch (status) {
      case "pending": return "Pending";
      case "preparing": return "Preparing";
      case "ready": return "Ready";
      case "delivered": return "Delivered";
      case "cancelled": return "Cancelled";
      default: return status;
    }
  };

  const totalRevenue = orders.reduce((sum, order) => sum + order.totalAmount, 0);
  const pendingOrders = orders.filter(order => order.status === "pending").length;
  const totalOrders = orders.length;

  return (
    <div className="min-h-screen bg-background font-body">
      <Header />
      <div className="container mx-auto p-6 pt-24">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage your restaurant menu and orders</p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm opacity-90">Total Revenue</p>
                  <p className="text-2xl font-bold">${totalRevenue.toFixed(2)}</p>
                </div>
                <DollarSign className="h-8 w-8 opacity-80" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm opacity-90">Menu Items</p>
                  <p className="text-2xl font-bold">{menuItems.length}</p>
                </div>
                <ChefHat className="h-8 w-8 opacity-80" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-r from-orange-500 to-orange-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm opacity-90">Pending Orders</p>
                  <p className="text-2xl font-bold">{pendingOrders}</p>
                </div>
                <ShoppingCart className="h-8 w-8 opacity-80" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm opacity-90">Total Orders</p>
                  <p className="text-2xl font-bold">{totalOrders}</p>
                </div>
                <Users className="h-8 w-8 opacity-80" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="menu" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="menu" className="flex items-center gap-2">
              <ChefHat className="h-4 w-4" />
              Menu Management
            </TabsTrigger>
            <TabsTrigger value="orders" className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              Orders Management
            </TabsTrigger>
            <TabsTrigger value="reservations" className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Reservations
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="menu" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Menu Management</span>
                  <Button 
                    onClick={() => setShowAddModal(true)}
                    className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add New Menu Item
                  </Button>
                </CardTitle>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Menu Items</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Vegetarian</TableHead>
                      <TableHead>Spicy</TableHead>
                      <TableHead>Featured</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {menuItems.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell>${item.price.toFixed(2)}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{item.category}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={item.isVegetarian ? "default" : "secondary"}>
                            {item.isVegetarian ? "Yes" : "No"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={item.isSpicy ? "destructive" : "secondary"}>
                            {item.isSpicy ? "Yes" : "No"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={item.isFeatured ? "default" : "secondary"}>
                            {item.isFeatured ? "Yes" : "No"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button variant="outline" size="icon" onClick={() => startEditing(item)}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button variant="destructive" size="icon" onClick={() => deleteMutation.mutate(item.id)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="orders" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Orders Management</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {orders.map((order) => (
                    <Card key={order.id} className="border-l-4 border-l-blue-500">
                      <CardContent className="p-6">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h3 className="font-semibold text-lg">{order.customerName}</h3>
                            <p className="text-muted-foreground">{order.customerPhone}</p>
                            <p className="text-sm text-muted-foreground">
                              {new Date(order.createdAt).toLocaleString()}
                            </p>
                          </div>
                          <div className="text-right">
                            <Badge className={`${getStatusColor(order.status)} text-white`}>
                              {getStatusText(order.status)}
                            </Badge>
                            <p className="text-lg font-bold mt-2">${order.totalAmount.toFixed(2)}</p>
                          </div>
                        </div>
                        <div className="space-y-2 mb-4">
                          {order.items.map((item, index) => (
                            <div key={index} className="flex justify-between text-sm">
                              <span>{item.name} x{item.quantity}</span>
                              <span>${(item.price * item.quantity).toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                        <div className="flex gap-2 items-center">
                          {order.orderCode && (
                            <Badge variant="outline" className="font-mono">#{order.orderCode}</Badge>
                          )}
                          {order.status === "pending" && (
                            <Button size="sm" onClick={() => updateOrderMutation.mutate({ id: order.id, status: "preparing" })}>
                              Start Preparing
                            </Button>
                          )}
                          {order.status === "preparing" && (
                            <Button size="sm" onClick={() => updateOrderMutation.mutate({ id: order.id, status: "ready" })}>
                              Mark Ready
                            </Button>
                          )}
                          {order.status === "ready" && (
                            <Button size="sm" onClick={() => updateOrderMutation.mutate({ id: order.id, status: "delivering" })}>
                              Mark On the Way
                            </Button>
                          )}
                          {order.status === "delivering" && (
                            <Button size="sm" onClick={() => updateOrderMutation.mutate({ id: order.id, status: "delivered" })}>
                              Mark Delivered
                            </Button>
                          )}
                          {order.status === "pending" && (
                            <Button variant="destructive" size="sm" onClick={() => updateOrderMutation.mutate({ id: order.id, status: "cancelled" })}>
                              Cancel Order
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reservations" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" /> Reservations
                </CardTitle>
                <div className="flex items-center gap-3">
                  <label className="text-sm text-muted-foreground">Date</label>
                  <Input type="date" value={reservationsDate} onChange={(e)=>setReservationsDate(e.target.value)} />
                </div>
              </CardHeader>
              <CardContent>
                {reservations.length === 0 ? (
                  <div className="text-center py-10 text-muted-foreground">No reservations for this date.</div>
                ) : (
                  <div className="grid md:grid-cols-2 gap-4">
                    {reservations.map((r) => (
                      <Card key={r.id} className="border-l-4 border-l-purple-500">
                        <CardContent className="p-5 space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="font-semibold">Table #{r.tableId}</div>
                            <Badge variant="outline">{r.status}</Badge>
                          </div>
                          <div className="grid grid-cols-2 gap-3 text-sm text-muted-foreground">
                            <div className="flex items-center gap-2"><User className="h-4 w-4"/>{r.customerName}</div>
                            <div className="flex items-center gap-2"><Phone className="h-4 w-4"/>{r.customerPhone}</div>
                            <div className="flex items-center gap-2 col-span-2"><Clock className="h-4 w-4"/> {new Date(r.startTime).toLocaleString()} → {new Date(r.endTime).toLocaleTimeString()}</div>
                            <div className="col-span-2">Party Size: <span className="font-medium text-foreground">{r.partySize}</span></div>
                            {r.notes && (<div className="col-span-2">Notes: {r.notes}</div>)}
                          </div>
                          <div className="flex gap-2">
                            {r.status === 'reserved' && (
                              <Button size="sm" onClick={()=>updateReservationMutation.mutate({ id: r.id, status: 'seated' })}>Seat</Button>
                            )}
                            {r.status === 'seated' && (
                              <Button size="sm" onClick={()=>updateReservationMutation.mutate({ id: r.id, status: 'completed' })}>Complete</Button>
                            )}
                            {r.status !== 'cancelled' && r.status !== 'completed' && (
                              <Button size="sm" variant="destructive" onClick={()=>updateReservationMutation.mutate({ id: r.id, status: 'cancelled' })}>Cancel</Button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Settings className="h-5 w-5 text-primary"/> Reservation Settings</CardTitle>
              </CardHeader>
              <CardContent className="grid md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <label className="text-sm">Opening Time</label>
                  <Select value={String(settings.openingTime)} onValueChange={(v)=>setSettings(s=>({ ...s, openingTime: Number(v) }))}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Select"/></SelectTrigger>
                    <SelectContent>
                      {Array.from({length:24}).map((_,h)=>{
                        const ampm = h>=12? 'PM':'AM';
                        const d = h===0?12: (h>12? h-12 : h);
                        const label = `${d}:00 ${ampm}`;
                        return (<SelectItem key={h} value={String(h)}>{label}</SelectItem>);
                      })}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm">Closing Time</label>
                  <Select value={String(settings.closingTime)} onValueChange={(v)=>setSettings(s=>({ ...s, closingTime: Number(v) }))}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Select"/></SelectTrigger>
                    <SelectContent>
                      {Array.from({length:24}).map((_,h)=>{
                        const ampm = h>=12? 'PM':'AM';
                        const d = h===0?12: (h>12? h-12 : h);
                        const label = `${d}:00 ${ampm}`;
                        return (<SelectItem key={h} value={String(h)}>{label}</SelectItem>);
                      })}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm">Interval Minutes</label>
                  <Input type="number" min={15} step={15} value={settings.intervalMinutes} onChange={(e)=>setSettings(s=>({ ...s, intervalMinutes: Number(e.target.value||30) }))} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm">Default Duration (minutes)</label>
                  <Input type="number" min={30} step={15} value={settings.defaultDuration} onChange={(e)=>setSettings(s=>({ ...s, defaultDuration: Number(e.target.value||90) }))} />
                </div>
                <div className="md:col-span-4">
                  <Button onClick={async () => {
                    const res = await fetch('/api/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(settings) });
                    if (res.ok) {
                      toast.success('Settings saved');
                    } else {
                      toast.error('Failed to save settings');
                    }
                  }}>Save Settings</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Add Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
              <CardHeader className="border-b">
                <CardTitle className="flex items-center gap-2 text-2xl">
                  <Plus className="h-6 w-6 text-blue-600" />
                  Add New Menu Item
                </CardTitle>
                <p className="text-muted-foreground">Fill in the details to add a new dish to your menu</p>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleSubmit(onSubmit)} className="grid md:grid-cols-2 gap-6">
                  {/* Basic Information */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-foreground border-b pb-2">Basic Information</h3>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">Dish Name *</label>
                      <Input placeholder="e.g., Grilled Salmon" {...register("name", { required: true })} />
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">Description</label>
                      <textarea 
                        placeholder="Describe the dish, ingredients, and cooking style..."
                        className="w-full min-h-[100px] border rounded-md px-3 py-2 bg-background resize-none"
                        {...register("description")}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">Price *</label>
                      <Input placeholder="0.00" type="number" step="0.01" {...register("price", { required: true })} />
                    </div>
                  </div>

                  {/* Additional Details */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-foreground border-b pb-2">Additional Details</h3>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">Image URL</label>
                      <Input placeholder="https://example.com/image.jpg" {...register("image")} />
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">Category</label>
                      <Input placeholder="e.g., Seafood, Pasta, Dessert" {...register("category")} />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-foreground">Vegetarian</label>
                        <select className="w-full border rounded-md px-3 py-2 bg-background" defaultValue="no" {...register("isVegetarian")}>
                          <option value="no">No</option>
                          <option value="yes">Yes</option>
                        </select>
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-foreground">Spicy</label>
                        <select className="w-full border rounded-md px-3 py-2 bg-background" defaultValue="no" {...register("isSpicy")}>
                          <option value="no">No</option>
                          <option value="yes">Yes</option>
                        </select>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">Featured</label>
                      <select className="w-full border rounded-md px-3 py-2 bg-background" defaultValue="no" {...register("isFeatured")}>
                        <option value="no">No</option>
                        <option value="yes">Yes</option>
                      </select>
                      {featuredCount.count >= 3 && (
                        <p className="text-sm text-red-600 font-medium">
                          ⚠️ Maximum 3 featured items reached ({featuredCount.count}/3)
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Current featured items: {featuredCount.count}/3
                      </p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-foreground">Rating</label>
                        <Input placeholder="4.8" type="number" step="0.1" {...register("rating")} />
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-foreground">Prep Time</label>
                        <Input placeholder="15-20 min" {...register("prepTime")} />
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="md:col-span-2 flex gap-3 pt-4 border-t">
                    <Button type="submit" className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700">
                      <Plus className="h-4 w-4 mr-2" />
                      Add Menu Item
                    </Button>
                    <Button type="button" variant="outline" onClick={closeAddModal} className="flex-1">
                      Cancel
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Featured Items Modal */}
        {showFeaturedModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-6xl mx-4 max-h-[90vh] overflow-y-auto">
              <CardHeader className="border-b">
                <CardTitle className="flex items-center gap-2 text-2xl">
                  <span className="text-yellow-600">⭐</span>
                  Featured Menu Items
                  <Badge variant="outline" className="ml-2">
                    {featuredCount.count}/3
                  </Badge>
                </CardTitle>
                <p className="text-muted-foreground">
                  These are your current featured items. Maximum 3 items allowed.
                </p>
              </CardHeader>
              <CardContent className="pt-6">
                {menuItems.filter(item => item.isFeatured).length > 0 ? (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {menuItems
                      .filter(item => item.isFeatured)
                      .map((item) => (
                        <Card key={item.id} className="group overflow-hidden hover:shadow-lg transition-all duration-300">
                          <div className="relative aspect-[4/3] overflow-hidden">
                            <img
                              src={item.image || "/placeholder.svg"}
                              alt={item.name}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            />
                            <div className="absolute top-2 left-2">
                              <Badge className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white border-0">
                                Featured
                              </Badge>
                            </div>
                            <div className="absolute top-2 right-2 flex gap-1">
                              {item.isVegetarian && (
                                <Badge className="bg-green-500 text-white text-xs">
                                  <span className="mr-1">🌱</span>
                                </Badge>
                              )}
                              {item.isSpicy && (
                                <Badge className="bg-red-500 text-white text-xs">
                                  <span className="mr-1">🔥</span>
                                </Badge>
                              )}
                            </div>
                          </div>
                          <CardContent className="p-4">
                            <div className="flex justify-between items-start mb-2">
                              <h3 className="font-semibold text-lg text-foreground">{item.name}</h3>
                              <span className="text-xl font-bold text-primary">
                                ${item.price.toFixed(2)}
                              </span>
                            </div>
                            <p className="text-muted-foreground text-sm mb-3 line-clamp-2">
                              {item.description || "No description available"}
                            </p>
                            <div className="flex items-center justify-between text-sm text-muted-foreground">
                              <span>⭐ {item.rating || 4.8}</span>
                              <span>⏱️ {item.prepTime || "15-20 min"}</span>
                            </div>
                            <div className="flex gap-2 mt-3">
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => {
                                  setShowFeaturedModal(false);
                                  startEditing(item);
                                }}
                                className="flex-1"
                              >
                                <Edit className="h-3 w-3 mr-1" />
                                Edit
                              </Button>
                              <Button 
                                variant="destructive" 
                                size="sm" 
                                onClick={() => {
                                  if (confirm(`Are you sure you want to remove "${item.name}" from featured items?`)) {
                                    updateMutation.mutate({
                                      id: item.id,
                                      isFeatured: false
                                    });
                                  }
                                }}
                                className="flex-1"
                              >
                                <Trash2 className="h-3 w-3 mr-1" />
                                Remove
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <div className="text-6xl mb-4">🍽️</div>
                    <h3 className="text-xl font-semibold text-foreground mb-2">No Featured Items Yet</h3>
                    <p className="text-muted-foreground mb-4">
                      Start featuring your best dishes to showcase them on the homepage.
                    </p>
                    <Button onClick={() => setShowFeaturedModal(false)}>
                      Close
                    </Button>
                  </div>
                )}
                <div className="flex justify-center mt-6 pt-4 border-t">
                  <Button variant="outline" onClick={() => setShowFeaturedModal(false)}>
                    Close Featured Items View
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Edit Modal */}
        {editingItem && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <Card className="w-full max-w-2xl mx-4">
              <CardHeader>
                <CardTitle>Edit Menu Item</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmitEdit(onEditSubmit)} className="grid md:grid-cols-6 gap-4">
                  <Input placeholder="Dish name" {...registerEdit("name", { required: true })} />
                  <Input placeholder="Description" {...registerEdit("description")} />
                  <Input placeholder="Price" type="number" step="0.01" {...registerEdit("price", { required: true })} />
                  <Input placeholder="Image URL" {...registerEdit("image")} />
                  <Input placeholder="Category" {...registerEdit("category")} />
                  <select className="border rounded-md px-3 py-2 bg-background" {...registerEdit("isVegetarian")}>
                    <option value="no">Vegetarian: No</option>
                    <option value="yes">Vegetarian: Yes</option>
                  </select>
                  <select className="border rounded-md px-3 py-2 bg-background" {...registerEdit("isSpicy")}>
                    <option value="no">Spicy: No</option>
                    <option value="yes">Spicy: Yes</option>
                  </select>
                  <div className="space-y-2">
                    <select className="border rounded-md px-3 py-2 bg-background w-full" {...registerEdit("isFeatured")}>
                      <option value="no">Featured: No</option>
                      <option value="yes">Featured: Yes</option>
                    </select>
                    {featuredCount.count >= 3 && !editingItem?.isFeatured && (
                      <p className="text-sm text-red-600 font-medium">
                        ⚠️ Maximum 3 featured items reached ({featuredCount.count}/3)
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Current featured items: {featuredCount.count}/3
                    </p>
                  </div>
                  <Input placeholder="Rating (e.g. 4.8)" type="number" step="0.1" {...registerEdit("rating")} />
                  <Input placeholder="Prep time (e.g. 15-20 min)" {...registerEdit("prepTime")} />
                  <div className="md:col-span-6 flex gap-2">
                    <Button type="submit" className="flex-1 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700">
                      Update Item
                    </Button>
                    <Button type="button" variant="outline" onClick={cancelEditing} className="flex-1">
                      Cancel
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default AdminPage;