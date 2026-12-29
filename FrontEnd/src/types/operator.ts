export interface Operator {
  OperatorID: string;
  SiteID: number;
  OperatorName: string;
  MobileNo: string | null;
  LicenseNo: string | null;
  RFIDCardNo: string | null;
  IsActive: boolean;
  SiteName: string;
  AssetID: string | null;
  AssetCode: string | null;
  AssetName: string | null;
  AssetTypeID: number | null;
  AssetTypeName: string | null;
}

export interface OperatorResponse {
  success: boolean;
  data: Operator[];
  statusCode: number;
}

export interface OperatorFormData {
  operatorName: string;
  mobileNo: string;
  licenseNo: string;
  siteId: string;
  assetId: string;
  isActive: boolean;
}