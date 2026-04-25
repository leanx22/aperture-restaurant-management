export type ProductData = {
    name: string,
    description: string,
    price: number,
    elaborationTime: number,
    photos: Blob[]
    type: string,
    slug?: string
}