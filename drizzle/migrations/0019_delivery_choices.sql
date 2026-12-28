ALTER TABLE public.profiles ADD COLUMN delivery_mode text NOT NULL DEFAULT 'office', ADD COLUMN carrier_id text NOT NULL DEFAULT 'zoom', ADD COLUMN delivery_notes text NOT NULL DEFAULT '';
ALTER TABLE public.orders ADD COLUMN delivery_mode text NOT NULL DEFAULT 'office', ADD COLUMN carrier_id text NOT NULL DEFAULT 'zoom', ADD COLUMN delivery_notes text NOT NULL DEFAULT '', ADD COLUMN carrier_name text NOT NULL DEFAULT 'ZOOM', ADD COLUMN carrier_tracking_url text NOT NULL DEFAULT 'https://zoom.red/tracking-de-envios-personas/', ADD COLUMN carrier_tracking_label text NOT NULL DEFAULT 'Rastrear envío ZOOM';
DO $$ DECLARE d text; BEGIN
SELECT pg_get_functiondef('public.place_order(jsonb)'::regprocedure) INTO d;
d := replace(d,'shipping_city,zoom_office) VALUES','shipping_city,zoom_office,delivery_mode,carrier_id,delivery_notes) VALUES');
d := replace(d,$s$coalesce(p_order->>'zoom_office',''));$s$, $s$coalesce(p_order->>'zoom_office',''),coalesce(p_order->>'delivery_mode','office'),coalesce(p_order->>'carrier_id','zoom'),coalesce(p_order->>'delivery_notes',''));$s$);
EXECUTE d;
SELECT pg_get_functiondef('public.admin_customer_directory(text,text,integer,integer)'::regprocedure) INTO d;
d := replace(d,$s$coalesce(p.zoom_office,'') AS zoom_office,$s$, $s$coalesce(p.zoom_office,'') AS zoom_office, coalesce(p.delivery_mode,'office') AS delivery_mode, coalesce(p.carrier_id,'zoom') AS carrier_id, coalesce(p.delivery_notes,'') AS delivery_notes,$s$);
EXECUTE d;
END $$;
CREATE FUNCTION public.capture_order_delivery() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE content jsonb; carriers jsonb; carrier jsonb;
BEGIN
SELECT site_content INTO content FROM public.store_settings WHERE id=true FOR SHARE;
IF NEW.delivery_mode NOT IN ('office','home') OR length(NEW.delivery_notes)>500 THEN RAISE EXCEPTION 'DELIVERY_INVALID'; END IF;
IF NEW.delivery_mode='home' THEN
IF coalesce(content->'delivery'->>'homeEnabled','true')='false' THEN RAISE EXCEPTION 'DELIVERY_UNAVAILABLE'; END IF;
NEW.zoom_office := ''; NEW.carrier_id := ''; NEW.carrier_name := ''; NEW.carrier_tracking_url := ''; NEW.carrier_tracking_label := '';
ELSE
carriers := coalesce(content->'delivery'->'carriers','[{"id":"zoom","name":"ZOOM","enabled":true,"trackingUrl":"https://zoom.red/tracking-de-envios-personas/","trackingLabel":"Rastrear envío ZOOM"},{"id":"mrw","name":"MRW","enabled":true},{"id":"tealca","name":"Tealca","enabled":true},{"id":"domesa","name":"Domesa","enabled":true}]'::jsonb);
SELECT c INTO carrier FROM jsonb_array_elements(carriers) c WHERE c->>'id'=NEW.carrier_id AND coalesce(c->>'enabled','true')='true' LIMIT 1;
IF carrier IS NULL OR length(trim(NEW.zoom_office))<2 THEN RAISE EXCEPTION 'DELIVERY_UNAVAILABLE'; END IF;
NEW.carrier_name := carrier->>'name';
NEW.carrier_tracking_url := coalesce(carrier->>'trackingUrl','');
NEW.carrier_tracking_label := coalesce(nullif(carrier->>'trackingLabel',''),'Rastrear envío ' || NEW.carrier_name);
END IF;
RETURN NEW;
END $$;
CREATE TRIGGER capture_order_delivery BEFORE INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION public.capture_order_delivery();