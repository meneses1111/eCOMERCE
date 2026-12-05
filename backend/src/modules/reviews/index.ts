import { Module } from "@medusajs/framework/utils"
import ReviewsService from "./service"

export const REVIEWS_MODULE = "rastroReviews"

export default Module(REVIEWS_MODULE, { service: ReviewsService })
